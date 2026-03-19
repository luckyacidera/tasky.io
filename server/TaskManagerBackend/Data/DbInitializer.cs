using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using TaskManagerBackend.Models.Domain;

namespace TaskManagerBackend.Data;

public static class DbInitializer
{
    private const string AdminRoleName = "Admin";
    private const string UserRoleName = "User";
    private const string AdminEmail = "admin@admin.com";
    private const string AdminPassword = "Admin123!";

    public static async Task InitializeAsync(IServiceProvider services, ILogger logger)
    {
        await using var scope = services.CreateAsyncScope();
        var scopedServices = scope.ServiceProvider;

        var dbContext = scopedServices.GetRequiredService<TaskDbContext>();
        var roleManager = scopedServices.GetRequiredService<RoleManager<IdentityRole>>();
        var userManager = scopedServices.GetRequiredService<UserManager<User>>();

        logger.LogInformation("Applying database migrations");
        await dbContext.Database.MigrateAsync();

        await EnsureRoleAsync(roleManager, AdminRoleName, logger);
        await EnsureRoleAsync(roleManager, UserRoleName, logger);
        await EnsureAdminUserAsync(userManager, logger);
    }

    private static async Task EnsureRoleAsync(RoleManager<IdentityRole> roleManager, string roleName, ILogger logger)
    {
        if (await roleManager.RoleExistsAsync(roleName))
        {
            logger.LogInformation("Role {RoleName} already exists", roleName);
            return;
        }

        var result = await roleManager.CreateAsync(new IdentityRole(roleName));

        if (!result.Succeeded)
        {
            throw new InvalidOperationException($"Failed to seed role '{roleName}': {string.Join(", ", result.Errors.Select(e => e.Description))}");
        }

        logger.LogInformation("Seeded role {RoleName}", roleName);
    }

    private static async Task EnsureAdminUserAsync(UserManager<User> userManager, ILogger logger)
    {
        var adminUser = await userManager.FindByEmailAsync(AdminEmail);

        if (adminUser is null)
        {
            adminUser = new User
            {
                Id = Guid.NewGuid().ToString(),
                UserName = AdminEmail,
                Email = AdminEmail,
                FirstName = "Admin",
                LastName = "User",
                EmailConfirmed = true,
                IsActive = true,
                UserCreated = DateTime.UtcNow,
            };

            var createResult = await userManager.CreateAsync(adminUser, AdminPassword);

            if (!createResult.Succeeded)
            {
                throw new InvalidOperationException($"Failed to seed admin user: {string.Join(", ", createResult.Errors.Select(e => e.Description))}");
            }

            logger.LogInformation("Seeded admin user {Email}", AdminEmail);
        }
        else
        {
            logger.LogInformation("Admin user {Email} already exists", AdminEmail);
        }

        if (await userManager.IsInRoleAsync(adminUser, AdminRoleName))
        {
            logger.LogInformation("Admin user {Email} already has role {RoleName}", AdminEmail, AdminRoleName);
            return;
        }

        var addToRoleResult = await userManager.AddToRoleAsync(adminUser, AdminRoleName);

        if (!addToRoleResult.Succeeded)
        {
            throw new InvalidOperationException($"Failed to assign admin role: {string.Join(", ", addToRoleResult.Errors.Select(e => e.Description))}");
        }

        logger.LogInformation("Assigned role {RoleName} to admin user {Email}", AdminRoleName, AdminEmail);
    }
}
