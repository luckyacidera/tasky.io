using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
namespace TaskManagerBackend.Data;
public class TaskDbContextFactory : IDesignTimeDbContextFactory<TaskDbContext>
{
    public TaskDbContext CreateDbContext(string[] args)
    {
        var connection = Environment.GetEnvironmentVariable("ConnectionStrings__TaskManagerConnection")
            ?? "Host=localhost;Database=tasky;Username=tasky";
        return new TaskDbContext(new DbContextOptionsBuilder<TaskDbContext>().UseNpgsql(connection).Options);
    }
}
