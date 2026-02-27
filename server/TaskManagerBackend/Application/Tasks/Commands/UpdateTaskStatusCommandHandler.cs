using MediatR;
using TaskManagerBackend.Exceptions;

namespace TaskManagerBackend.Application.Tasks.Commands;

public class UpdateTaskStatusCommandHandler : IRequestHandler<UpdateTaskStatusCommand>
{
    private readonly ITaskService _taskService;

    public UpdateTaskStatusCommandHandler(ITaskService taskService)
    {
        _taskService = taskService;
    }

    public async Task Handle(UpdateTaskStatusCommand request, CancellationToken cancellationToken)
    {
        var updated = await _taskService.UpdateStatusAsync(request.Id, request.Request.StatusName);
        if (!updated)
        {
            throw new NotFoundException($"Task with ID {request.Id} not found");
        }
    }
}
