using MediatR;
using TaskManagerBackend.DTOs.Task;

namespace TaskManagerBackend.Application.Tasks.Commands;

public record UpdateTaskCommand(int Id, UpdateTaskRequestDto Request) : IRequest<TaskDto>;
