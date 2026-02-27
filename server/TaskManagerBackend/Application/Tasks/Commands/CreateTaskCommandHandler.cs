using MediatR;
using TaskManagerBackend.Application.Abstractions;
using TaskManagerBackend.DTOs.Task;
using TaskManagerBackend.Exceptions;

namespace TaskManagerBackend.Application.Tasks.Commands;

public class CreateTaskCommandHandler : IRequestHandler<CreateTaskCommand, TaskDto>
{
    private readonly ITaskService _taskService;
    private readonly IUserContext _userContext;

    public CreateTaskCommandHandler(ITaskService taskService, IUserContext userContext)
    {
        _taskService = taskService;
        _userContext = userContext;
    }

    public Task<TaskDto> Handle(CreateTaskCommand request, CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(_userContext.UserId))
        {
            throw new ForbiddenException("User not authenticated");
        }

        return _taskService.CreateTaskAsync(request.Request, _userContext.UserId);
    }
}
