using MediatR;
using TaskManagerBackend.DTOs.Status;

namespace TaskManagerBackend.Application.Tasks.Commands;

public record UpdateTaskStatusCommand(int Id, StatusUpdateDto Request) : IRequest;
