using TaskManagerBackend.Repositories.Implementations;
using TaskManagerBackend.Repositories.Interfaces;
using TaskManagerBackend.Services;
using TaskManagerBackend.Services.Interfaces;

namespace TaskManagerBackend.Infrastructure.DependencyInjection;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services)
    {
        services.AddScoped<ITaskService, TaskService>();
        services.AddScoped<ITaskRepository, TaskRepository>();

        services.AddScoped<ICategoryService, CategoryService>();
        services.AddScoped<ICategoryRepository, CategoryRepository>();

        services.AddScoped<ICommentService, CommentService>();
        services.AddScoped<ICommentRepository, CommentRepository>();

        services.AddScoped<IAttachmentService, AttachmentService>();
        services.AddScoped<IAttachmentRepository, LocalAttachmentRepository>();

        services.AddScoped<ICheckListService, CheckListService>();
        services.AddScoped<ICheckListRepository, CheckListRepository>();

        services.AddScoped<ITaskAssignmentService, TaskAssignmentService>();
        services.AddScoped<ITaskAssignmentRepository, TaskAssignmentRepository>();

        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IUserRepository, UserRepository>();

        return services;
    }
}
