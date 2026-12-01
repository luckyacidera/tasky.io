using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Linq;
using TaskManagerBackend.Data;
using TaskManagerBackend.Mappings;
using TaskManagerBackend.Middlewares;
using TaskManagerBackend.Models.Domain;
using TaskManagerBackend.Repositories.Implementations;
using TaskManagerBackend.Repositories.Interfaces;
using TaskManagerBackend.Services;
using TaskManagerBackend.Services.Interfaces;

var builder = WebApplication.CreateBuilder(args);
if (string.IsNullOrWhiteSpace(builder.Configuration["Jwt:Key"]) ||
    builder.Configuration["Jwt:Key"]!.Length < 32)
    throw new InvalidOperationException("Configure a JWT signing key of at least 32 characters via user secrets or Jwt__Key.");
builder.Logging.AddConsole();


// Controllers
builder.Services.AddControllers();
builder.Services.AddHttpContextAccessor();

// Swagger + JWT Authorization
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo { Title = "Task Manager API", Version = "v1" });

    // Add JWT Bearer
    options.AddSecurityDefinition(JwtBearerDefaults.AuthenticationScheme, new OpenApiSecurityScheme
    {
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = JwtBearerDefaults.AuthenticationScheme,
        BearerFormat = "JWT",
        Description = "Enter 'Bearer {token}'"
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = JwtBearerDefaults.AuthenticationScheme
                }
            },
            new List<string>()
        }
    });
});


// DbContext
builder.Services.AddDbContext<TaskDbContext>(options =>
{
    options.UseNpgsql(builder.Configuration.GetConnectionString("TaskManagerConnection"));
    if (builder.Environment.IsDevelopment() && builder.Configuration.GetValue<bool>("Database:LogSensitiveData"))
        options.EnableSensitiveDataLogging();
});


// Identity
builder.Services.AddIdentity<User, IdentityRole>()
    .AddRoles<IdentityRole>()
    .AddEntityFrameworkStores<TaskDbContext>()
    .AddDefaultTokenProviders();

// Identity Options
builder.Services.Configure<IdentityOptions>(options =>
{
    options.Password.RequireDigit = true;
    options.Password.RequiredLength = 8;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequireUppercase = true;
    options.Password.RequireLowercase = true;

    options.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(5);
    options.Lockout.MaxFailedAccessAttempts = 5;
    options.Lockout.AllowedForNewUsers = true;

    options.User.RequireUniqueEmail = true;
});

builder.Services.AddAuthentication(options => {
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultScheme = JwtBearerDefaults.AuthenticationScheme;})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        ValidAudience = builder.Configuration["Jwt:Audience"],
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!))
    };

    options.Events = new JwtBearerEvents
    {
        OnMessageReceived = context =>
        {
            var cookieToken = context.Request.Cookies["jwt"];
            var authorizationHeader = context.Request.Headers.Authorization.FirstOrDefault();
            var bearerToken = authorizationHeader?.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase) == true
                ? authorizationHeader["Bearer ".Length..].Trim()
                : null;

            context.Token = !string.IsNullOrWhiteSpace(cookieToken)
                ? cookieToken
                : bearerToken;
            var logger = context.HttpContext.RequestServices
                .GetRequiredService<ILoggerFactory>()
                .CreateLogger("AuthDebug");
            logger.LogInformation(
                "JWT message received for {Path}. Cookie present: {HasCookie}. Bearer present: {HasBearer}. Using source: {Source}",
                context.Request.Path,
                !string.IsNullOrWhiteSpace(cookieToken),
                !string.IsNullOrWhiteSpace(bearerToken),
                !string.IsNullOrWhiteSpace(cookieToken) ? "cookie" : !string.IsNullOrWhiteSpace(bearerToken) ? "bearer" : "none");
            return Task.CompletedTask;
        },
        OnTokenValidated = async context =>
        {
            var userManager = context.HttpContext.RequestServices.GetRequiredService<UserManager<User>>();
            var currentId = context.Principal?.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            var currentUser = string.IsNullOrWhiteSpace(currentId) ? null : await userManager.FindByIdAsync(currentId);
            if (currentUser is null || !currentUser.IsActive)
            {
                context.Fail("Account is not active");
                return;
            }
            var logger = context.HttpContext.RequestServices
                .GetRequiredService<ILoggerFactory>()
                .CreateLogger("AuthDebug");
            logger.LogInformation("JWT token validated for {Path}. User: {User}", context.Request.Path, context.Principal?.Identity?.Name ?? "unknown");
        },
        OnAuthenticationFailed = context =>
        {
            var logger = context.HttpContext.RequestServices
                .GetRequiredService<ILoggerFactory>()
                .CreateLogger("AuthDebug");
            logger.LogWarning(context.Exception, "JWT authentication failed for {Path}", context.Request.Path);
            return Task.CompletedTask;
        }
    };
});

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? new[] { "https://localhost:5173", "http://localhost:5173" })
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});



builder.Services.AddScoped<ITaskService, TaskService>();
builder.Services.AddScoped<ITaskRepository, TaskRepository>();

builder.Services.AddScoped<ICategoryService, CategoryService>();
builder.Services.AddScoped<ICategoryRepository, CategoryRepository>();

builder.Services.AddScoped<ICommentService, CommentService>();
builder.Services.AddScoped<ICommentRepository, CommentRepository>();

builder.Services.AddScoped<IAttachmentService, AttachmentService>();
builder.Services.AddScoped<IAttachmentRepository, LocalAttachmentRepository>();

builder.Services.AddScoped<ICheckListService, CheckListService>();
builder.Services.AddScoped<ICheckListRepository, CheckListRepository>();

builder.Services.AddScoped<ITaskAssignmentService, TaskAssignmentService>();
builder.Services.AddScoped<ITaskAssignmentRepository, TaskAssignmentRepository>();

builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddAutoMapper(_ => { }, typeof(AutoMappingProfile));

builder.Services.AddAuthorization();
builder.Services.AddSingleton<IAuthorizationMiddlewareResultHandler, RoleAuthorizationMiddlewareResultHandler>();

var app = builder.Build();
var attachmentsPath = Path.Combine(Directory.GetCurrentDirectory(), "UploadedAttachments");
var startupLogger = app.Services.GetRequiredService<ILoggerFactory>().CreateLogger("Startup");

Directory.CreateDirectory(attachmentsPath);

await DbInitializer.InitializeAsync(app.Services, startupLogger);

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// Validate request DTOs at the API boundary; never rewrite submitted credentials or JSON strings.
app.UseMiddleware<ExceptionHandlingMiddleware>();
if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}
app.UseCors("AllowFrontend");
app.UseAuthentication();
app.UseAuthorization();

// Attachments are accessed through authenticated /api/Attachment/download/{id} only.

app.MapControllers();


app.Run();
