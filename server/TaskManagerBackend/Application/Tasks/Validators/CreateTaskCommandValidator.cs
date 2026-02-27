using FluentValidation;
using TaskManagerBackend.Application.Tasks.Commands;

namespace TaskManagerBackend.Application.Tasks.Validators;

public class CreateTaskCommandValidator : AbstractValidator<CreateTaskCommand>
{
    public CreateTaskCommandValidator()
    {
        RuleFor(x => x.Request.Title).NotEmpty().MaximumLength(200);
        RuleFor(x => x.Request.Description).MaximumLength(2000);
        RuleFor(x => x.Request.DueDate).GreaterThan(DateTime.UtcNow).When(x => x.Request.DueDate.HasValue);
    }
}
