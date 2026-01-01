using MediatR;
using TaskManagerBackend.DTOs.Task;

namespace TaskManagerBackend.Application.Tasks.Queries;

public record GetTaskByIdQuery(int Id) : IRequest<TaskDto>;
