using MediatR;

namespace TaskManagerBackend.Application.Tasks.Commands;

public record DeleteTaskCommand(int Id) : IRequest;
