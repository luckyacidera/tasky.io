using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using TaskManagerBackend.Data;
using TaskManagerBackend.DTOs.Attachment;
using TaskManagerBackend.Models.Domain;
using TaskManagerBackend.Repositories.Interfaces;

namespace TaskManagerBackend.Repositories.Implementations
{
    public class LocalAttachmentRepository : IAttachmentRepository
    {
        private readonly IWebHostEnvironment webHostEnvironment;
        private readonly TaskDbContext dbContext;

        public LocalAttachmentRepository(IWebHostEnvironment webHostEnvironment, TaskDbContext dbContext)
        {
            this.webHostEnvironment = webHostEnvironment;
            this.dbContext = dbContext;
        }

        public async Task<List<Attachment>> GetByTaskIdAsync(int taskId)
        {
            return await dbContext.Attachments
                .Where(a => a.TaskId == taskId)
                .ToListAsync();
        }

        public async Task<Attachment?> GetByIdAsync(int id)
        {
            return await dbContext.Attachments.FirstOrDefaultAsync(a => a.Id == id);
        }

        public async Task DeleteAsync(Attachment attachment)
        {
            var localFilePath = Path.Combine(
                webHostEnvironment.ContentRootPath,
                "UploadedAttachments",
                attachment.TaskId.ToString(),
                Path.GetFileName(attachment.FilePath)
            );

            // Remove physical file
            if (File.Exists(localFilePath))
                File.Delete(localFilePath);

            dbContext.Attachments.Remove(attachment);
            await dbContext.SaveChangesAsync();
        }

        public async Task<Attachment> UploadAsync(Attachment attachment, int taskId)
        {
            var storedFileName = $"{Guid.NewGuid():N}{attachment.FileExtension}";
            var localFilePath = Path.Combine(
                webHostEnvironment.ContentRootPath,
                "UploadedAttachments",
                taskId.ToString(),
                storedFileName
            );

            // Ensure directory exists
            var folderPath = Path.GetDirectoryName(localFilePath);
            if (!Directory.Exists(folderPath))
            {
                Directory.CreateDirectory(folderPath);
            }

            // Upload Image to Local Path
            using var stream = new FileStream(localFilePath, FileMode.Create);
            await attachment.File.CopyToAsync(stream);


            // Public static serving is disabled. Expose an authenticated download endpoint.
            // Persist a non-public path; the authorized endpoint resolves it.
            attachment.FilePath = $"/UploadedAttachments/{taskId}/{storedFileName}";

            await dbContext.Attachments.AddAsync(attachment);
            await dbContext.SaveChangesAsync();

            return attachment;

        }

    }
}
