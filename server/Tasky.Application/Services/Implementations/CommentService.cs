using AutoMapper;
using TaskManagerBackend.DTOs.Comment;
using TaskManagerBackend.Exceptions;
using TaskManagerBackend.Models.Domain;
using TaskManagerBackend.Repositories.Interfaces;
using TaskManagerBackend.Services.Interfaces;

namespace TaskManagerBackend.Services
{
    public class CommentService : ICommentService
    {
        private readonly ICommentRepository _commentRepository;
        private readonly ITaskRepository _taskRepository;
        private readonly IMapper _mapper;
        private readonly IAttachmentRepository _attachments;

        public CommentService(ICommentRepository commentRepository, ITaskRepository taskRepository ,IMapper mapper, IAttachmentRepository attachments)
        {
            _commentRepository = commentRepository;
            _taskRepository = taskRepository;
            _mapper = mapper;
            _attachments = attachments;
        }

        public async Task<CommentDto> GetCommentByIdAsync(int commentId)
        {
            var comment = await _commentRepository.GetCommentByIdAsync(commentId)
                ?? throw new NotFoundException($"Comment with ID {commentId} not found");

            return _mapper.Map<CommentDto>(comment);
        }

        public async Task<List<CommentDto>> GetCommentsByTaskAsync(int taskId)
        {
            var task = await _taskRepository.GetTaskByIdAsync(taskId)
                ?? throw new NotFoundException($"Task with ID {taskId} not found");

            var comments = await _commentRepository.GetCommentsByTaskAsync(taskId);

            return _mapper.Map<List<CommentDto>>(comments ?? new List<Comment>());
        }

        public async Task<CommentDto> CreateCommentAsync(int taskId, CreateCommentRequestDto dto, string userId, bool isAdmin = false)
        {
            var task = await _taskRepository.GetTaskByIdAsync(taskId);
            if (task == null) throw new NotFoundException($"Task with ID {taskId} not found");
            if (!isAdmin && task.CreatedById != userId && !task.AssignedUsers.Any(u => u.UserId == userId))
                throw new ForbiddenException("You are not assigned to this task and cannot comment.");


            var comment = _mapper.Map<Comment>(dto);
            comment.TaskId = taskId;
            comment.UserId = userId;
            comment.DateCreated = DateTime.UtcNow;

            foreach (var id in dto.AttachmentIds.Distinct())
            {
                var file = await _attachments.GetByIdAsync(id) ?? throw new BadRequestException("Attachment not found.");
                if (file.TaskId != taskId || file.UploadedById != userId || file.CommentId != null)
                    throw new ForbiddenException("Attach only your own unused uploads from this task.");
                comment.Attachments.Add(file);
            }
            var created = await _commentRepository.CreateCommentAsync(comment);
            return _mapper.Map<CommentDto>(created);
        }

        public async Task<CommentDto> UpdateCommentAsync(int commentId, UpdateCommentRequestDto dto, string userId)
        {
            var comment = await _commentRepository.GetCommentByIdAsync(commentId);
            
            if (comment == null) throw new NotFoundException($"Comment with ID {commentId} not found");
            if (comment.UserId != userId)
                throw new ForbiddenException("You are not authorized to update this comment");

            _mapper.Map(dto, comment);

            var updated = await _commentRepository.UpdateCommentAsync(comment);
            return _mapper.Map<CommentDto>(updated);
        }

        public async Task DeleteCommentAsync(int commentId, string userId)
        {
            var comment = await _commentRepository.GetCommentByIdAsync(commentId)
                ?? throw new NotFoundException($"Comment with ID {commentId} not found");

            if (comment.UserId != userId)
                throw new ForbiddenException("You are not authorized to delete this comment");

            var success = await _commentRepository.DeleteCommentAsync(comment);
            if (!success)
                throw new ApplicationException("Failed to delete comment");
        }
    }
}
