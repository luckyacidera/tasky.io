using MediatR;
using TaskManagerBackend.DTOs.SearchFilters;

namespace TaskManagerBackend.Application.Tasks.Queries;

public record GetAllTasksQuery(TaskQueryParameters Filters) : IRequest<PaginatedTaskResponse>;
