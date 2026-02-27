using MediatR;
using TaskManagerBackend.Application.Abstractions;
using TaskManagerBackend.Exceptions;

namespace TaskManagerBackend.Application.Tasks.Commands;

public class DeleteTaskCommandHandler : IRequestHandler<DeleteTaskCommand>
{
    private readonly ITaskService _taskService;
    private readonly IUserContext _userContext;

    public DeleteTaskCommandHandler(ITaskService taskService, IUserContext userContext)
    {
        _taskService = taskService;
        _userContext = userContext;
    }

    public async Task Handle(DeleteTaskCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(_userContext.UserId))
        {
            throw new ForbiddenException("User not authenticated");
        }

        await _taskService.DeleteTaskAsync(request.Id, _userContext.UserId, _userContext.IsAdmin);
    }
}
