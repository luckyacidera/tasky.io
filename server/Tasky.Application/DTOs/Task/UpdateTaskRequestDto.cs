using System.ComponentModel.DataAnnotations;
using TaskManagerBackend.DTOs.Attachment;
using TaskManagerBackend.DTOs.CheckList;
using TaskManagerBackend.Helpers;

namespace TaskManagerBackend.DTOs.Task
{
    public class UpdateTaskRequestDto
    {
        public int? OrganizationId { get; set; }
        [StringLength(100, ErrorMessage = "Title cannot exceed 100 characters")]
        public string? Title { get; set; }

        [StringLength(1000, ErrorMessage = "Description cannot exceed 1000 characters")]
        public string? Description { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "Invalid Category ID")]
        public int CategoryId { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "Invalid Priority ID")]
        public int PriorityId { get; set; }

        [Range(1, int.MaxValue, ErrorMessage = "Invalid Status ID")]
        public int StatusId { get; set; }

        // Allow editing overdue tasks without forcing a new due date.
        public DateTime? DueDate { get; set; }

        public List<string> AssignedUserIds { get; set; }
        public List<CheckListDto> ChecklistItems { get; set; }
    }
}