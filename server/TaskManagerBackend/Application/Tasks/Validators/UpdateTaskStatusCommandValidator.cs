using FluentValidation;
using TaskManagerBackend.Application.Tasks.Commands;

namespace TaskManagerBackend.Application.Tasks.Validators;

public class UpdateTaskStatusCommandValidator : AbstractValidator<UpdateTaskStatusCommand>
{
    public UpdateTaskStatusCommandValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
        RuleFor(x => x.Request.StatusName).NotEmpty();
    }
}
