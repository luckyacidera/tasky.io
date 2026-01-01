using FluentValidation;
using TaskManagerBackend.Application.Tasks.Queries;

namespace TaskManagerBackend.Application.Tasks.Validators;

public class GetTaskByIdQueryValidator : AbstractValidator<GetTaskByIdQuery>
{
    public GetTaskByIdQueryValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
    }
}
