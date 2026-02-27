using MediatR;
using TaskManagerBackend.DTOs.Task;

namespace TaskManagerBackend.Application.Tasks.Queries;

public class GetTaskByIdQueryHandler : IRequestHandler<GetTaskByIdQuery, TaskDto>
{
    private readonly ITaskService _taskService;

    public GetTaskByIdQueryHandler(ITaskService taskService)
    {
        _taskService = taskService;
    }

    public Task<TaskDto> Handle(GetTaskByIdQuery request, CancellationToken cancellationToken)
        => _taskService.GetTaskByIdAsync(request.Id);
}
