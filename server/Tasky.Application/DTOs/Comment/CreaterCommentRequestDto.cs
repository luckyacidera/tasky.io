using System.ComponentModel.DataAnnotations;

namespace TaskManagerBackend.DTOs.Comment
{
    /// <summary>
    /// Request DTO for creating a new comment
    /// </summary>
    public sealed record CreateCommentRequestDto
    {
        [MaxLength(10)]
        public List<int> AttachmentIds { get; init; } = new();
        [Required(ErrorMessage = "Comment content is required")]
        [MinLength(5, ErrorMessage = "Comment must be at least 5 characters")]
        [MaxLength(2000, ErrorMessage = "Comment cannot exceed 2000 characters")]
        [DataType(DataType.MultilineText)]
        public string Content { get; init; } = string.Empty;
    }
}
