using System.ComponentModel.DataAnnotations;

namespace TaskManagerBackend.DTOs.User;

public sealed class UpdateProfileRequestDto
{
    [Required, StringLength(80, MinimumLength = 1)]
    public string FirstName { get; set; } = string.Empty;

    [Required, StringLength(80, MinimumLength = 1)]
    public string LastName { get; set; } = string.Empty;
}
