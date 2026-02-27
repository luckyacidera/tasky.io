using MediatR;
using TaskManagerBackend.Application.Abstractions;
using TaskManagerBackend.DTOs.SearchFilters;

namespace TaskManagerBackend.Application.Tasks.Queries;

public class GetAllTasksQueryHandler : IRequestHandler<GetAllTasksQuery, PaginatedTaskResponse>
{
    private readonly ITaskService _taskService;
    private readonly IUserContext _userContext;

    public GetAllTasksQueryHandler(ITaskService taskService, IUserContext userContext)
    {
        _taskService = taskService;
        _userContext = userContext;
    }

    public Task<PaginatedTaskResponse> Handle(GetAllTasksQuery request, CancellationToken cancellationToken)
        => _taskService.GetAllTasksAsync(request.Filters, _userContext.UserId, _userContext.UserRole);
}
