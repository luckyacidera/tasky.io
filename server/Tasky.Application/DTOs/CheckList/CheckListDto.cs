using System.ComponentModel.DataAnnotations;

namespace TaskManagerBackend.DTOs.CheckList
{
    /// <summary>
    /// Response DTO for checklist item data
    /// </summary>
    public sealed record CheckListDto
    {
        public int Id { get; init; }

        [Required]
        [StringLength(500)]
        public string Description { get; init; } = string.Empty;

        public string? CompletedById { get; init; }
        public string? CompletedByName { get; init; }
        public DateTime? CompletedAt { get; init; }
        public int Version { get; init; }
        public bool IsCompleted { get; init; }
    }
}
