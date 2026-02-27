namespace TaskManagerBackend.Application.Abstractions;

public interface IUserContext
{
    string? UserId { get; }
    string? UserRole { get; }
    bool IsAdmin { get; }
}
