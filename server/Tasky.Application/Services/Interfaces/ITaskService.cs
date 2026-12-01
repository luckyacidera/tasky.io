using TaskManagerBackend.DTOs.SearchFilters;
using TaskManagerBackend.DTOs.Task;
using TaskManagerBackend.Models.Domain;

public interface ITaskService
{
    Task<PaginatedTaskResponse> GetAllTasksAsync(TaskQueryParameters parameters, string? userId, string? userRole);
    Task<TaskDto?> GetTaskByIdAsync(int taskId, string? userId = null, bool isAdmin = false);
    Task<TaskDto> CreateTaskAsync(AddTaskRequestDto dto, string userId);
    Task<TaskDto?> UpdateTaskAsync(int taskId, UpdateTaskRequestDto dto, string userId);
    Task<bool> UpdateStatusAsync(int taskId, string statusName, string? userId, bool isAdmin);
    Task DeleteTaskAsync(int taskId, string userId, bool isAdmin);
}
