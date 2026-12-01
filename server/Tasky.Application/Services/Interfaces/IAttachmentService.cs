using TaskManagerBackend.DTOs.Attachment;

namespace TaskManagerBackend.Services.Interfaces
{
    public interface IAttachmentService
    {
        Task<AttachmentDto> UploadAsync(UploadAttachmentRequestDto request, string userId, int taskId, bool isAdmin = false);
        Task<AttachmentDto> GetAttachmentByIdAsync(int id);
        Task<List<AttachmentDto>> GetAttachmentsByTaskIdAsync(int taskId, string userId, bool isAdmin);
        Task<DownloadResult> DownloadAttachmentAsync(int attachmentId, string contentRootPath, string userId, bool isAdmin);
        Task DeleteAttachmentAsync(int id, string userId);
        Task<string> GetFilePathAsync(int id);
    }
}
