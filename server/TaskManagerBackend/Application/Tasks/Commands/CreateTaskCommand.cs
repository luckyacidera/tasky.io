using MediatR;
using TaskManagerBackend.DTOs.Task;

namespace TaskManagerBackend.Application.Tasks.Commands;

public record CreateTaskCommand(AddTaskRequestDto Request) : IRequest<TaskDto>;
