using FluentValidation;
using TaskManagerBackend.Application.Tasks.Commands;

namespace TaskManagerBackend.Application.Tasks.Validators;

public class DeleteTaskCommandValidator : AbstractValidator<DeleteTaskCommand>
{
    public DeleteTaskCommandValidator()
    {
        RuleFor(x => x.Id).GreaterThan(0);
    }
}
