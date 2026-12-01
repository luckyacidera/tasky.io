using Microsoft.EntityFrameworkCore;
using TaskManagerBackend.Data;
using TaskManagerBackend.DTOs.Attachment;
using TaskManagerBackend.DTOs.CheckList;
using TaskManagerBackend.Models.Domain;
using TaskManagerBackend.Repositories.Interfaces;

namespace TaskManagerBackend.Repositories.Implementations
{
    public class TaskRepository : ITaskRepository
    {
        private readonly TaskDbContext dbContext;

        public TaskRepository(TaskDbContext dbContext)
        {
            this.dbContext = dbContext;
        }

        public async Task<TaskItem?> GetTaskByIdAsync(int id)
        {
            return await dbContext.Tasks
                .Include(t => t.AssignedUsers).ThenInclude(ta => ta.User)
                .Include(t => t.CheckListItems)
                .Include(t => t.Attachments)
                .Include(t => t.Comments).ThenInclude(c => c.User)
                .Include(t => t.Comments).ThenInclude(c => c.Attachments)
                .Include(t => t.Category)
                .Include(t => t.Priority)
                .Include(t => t.Status)
                .Include(t => t.Organization)
                .Include(t => t.CreatedBy)
                .FirstOrDefaultAsync(t => t.Id == id);
        }

        public async Task<IQueryable<TaskItem>> GetFilteredTasksQueryAsync(
            string? search,
            string? category,
            string? priority,
            string? status,
            string? sortBy,
            bool isAscending,
            string? userId,
            string? userRole,
            string? type)
        {
            var query = dbContext.Tasks
                .Include(t => t.AssignedUsers).ThenInclude(ta => ta.User)
                .Include(t => t.CheckListItems)
                .Include(t => t.Attachments)
                .Include(t => t.Category)
                .Include(t => t.Priority)
                .Include(t => t.Status)
                .Include(t => t.Organization)
                .Include(t => t.CreatedBy)
                .AsQueryable();

            // Never allow a requested view to bypass visibility restrictions.
            if (!string.Equals(userRole, "Admin", StringComparison.OrdinalIgnoreCase))
                query = query.Where(t => t.CreatedById == userId || t.AssignedUsers.Any(a => a.UserId == userId));

            if (type == "created")
                query = query.Where(t => t.CreatedById == userId);
            else if (type == "assigned")
                query = query.Where(t => t.AssignedUsers.Any(a => a.UserId == userId));

            // Filter by search
            if (!string.IsNullOrWhiteSpace(search))
            {
                query = query.Where(t =>
                    t.Title.Contains(search) ||
                    t.AssignedUsers.Any(au =>
                        (au.User.FirstName + " " + au.User.LastName).Contains(search)));
            }

            // Filter by category, priority, and status
            if (!string.IsNullOrWhiteSpace(category))
                query = query.Where(t => t.Category.Name == category);

            if (!string.IsNullOrWhiteSpace(priority))
                query = query.Where(t => t.Priority.Name == priority);

            if (!string.IsNullOrWhiteSpace(status))
                query = query.Where(t => t.Status.Name == status);

            // Sorting logic
            if (!string.IsNullOrWhiteSpace(sortBy))
            {
                query = sortBy.ToLower() switch
                {
                    "title" => isAscending ? query.OrderBy(t => t.Title) : query.OrderByDescending(t => t.Title),
                    "duedate" => isAscending ? query.OrderBy(t => t.DueDate) : query.OrderByDescending(t => t.DueDate),
                    "priority" => isAscending ? query.OrderBy(t => t.Priority.Name) : query.OrderByDescending(t => t.Priority.Name),
                    "status" => isAscending ? query.OrderBy(t => t.Status.Name) : query.OrderByDescending(t => t.Status.Name),
                    "category" => isAscending ? query.OrderBy(t => t.Category.Name) : query.OrderByDescending(t => t.Category.Name),
                    "datecreated" => isAscending ? query.OrderBy(t => t.DateCreated) : query.OrderByDescending(t => t.DateCreated),
                    "createdby" => isAscending
                        ? query.OrderBy(t => t.CreatedBy.FirstName + " " + t.CreatedBy.LastName)
                        : query.OrderByDescending(t => t.CreatedBy.FirstName + " " + t.CreatedBy.LastName),
                    _ => query
                };
            }

            return await Task.FromResult(string.IsNullOrWhiteSpace(sortBy)
                ? query.OrderByDescending(t => t.DateCreated).ThenByDescending(t => t.Id)
                : query);
        }

        public async Task ValidateOrganizationTaskAsync(int? organizationId, string creatorId, IEnumerable<string> assignedUserIds)
        {
            if (organizationId == null) return;
            var organization = await dbContext.Organizations.Include(o => o.Members).FirstOrDefaultAsync(o => o.Id == organizationId);
            if (organization == null || organization.OwnerId != creatorId)
                throw new TaskManagerBackend.Exceptions.ForbiddenException("Only the organization leader can create or edit organization tasks.");
            var ids = assignedUserIds.Distinct().ToArray();
            if (ids.Any(id => !organization.Members.Any(m => m.UserId == id)))
                throw new TaskManagerBackend.Exceptions.BadRequestException("Assign organization tasks only to its members.");
        }

        public async Task<TaskItem> CreateTaskAsync(TaskItem task)
        {
            await dbContext.Tasks.AddAsync(task);
            await dbContext.SaveChangesAsync();
            return task;
        }

        public async Task<TaskItem?> UpdateTaskAsync(TaskItem task)
        {
            var existingTask = await dbContext.Tasks.FindAsync(task.Id);
            if (existingTask == null) return null;

            dbContext.Entry(existingTask).CurrentValues.SetValues(task);
            await dbContext.SaveChangesAsync();
            return existingTask;
        }

        public async Task<bool?> DeleteTaskAsync(TaskItem task)
        {
            var existingTask = await dbContext.Tasks.FindAsync(task.Id);
            if (existingTask == null) return null;

            dbContext.Tasks.Remove(existingTask);
            await dbContext.SaveChangesAsync();
            return true;
        }

        public async Task<bool> UpdateStatusAsync(int taskId, string statusName)
        {
            var task = await dbContext.Tasks.FirstOrDefaultAsync(t => t.Id == taskId);
            if (task == null) return false;

            var status = await dbContext.Statuses.FirstOrDefaultAsync(s => s.Name == statusName);
            if (status == null) return false;

            task.StatusId = status.Id;
            task.DateModified = DateTime.UtcNow;

            dbContext.Tasks.Update(task);
            await dbContext.SaveChangesAsync();

            return true;
        }

        public async Task UpdateTaskAssignmentsAsync(int taskId, List<string> assignedUserIds)
        {
            var existingAssignments = await dbContext.TaskAssignments
                .Where(ta => ta.TaskId == taskId)
                .ToListAsync();

            var requested = assignedUserIds.Distinct().ToHashSet();
            dbContext.TaskAssignments.RemoveRange(existingAssignments.Where(a => !requested.Contains(a.UserId)));
            var newIds = requested.Except(existingAssignments.Select(a => a.UserId)).ToArray();
            var organizationId = await dbContext.Tasks.Where(t => t.Id == taskId).Select(t => t.OrganizationId).SingleAsync();
            if (organizationId.HasValue && newIds.Length > 0)
            {
                var members = await dbContext.OrganizationMembers.Where(m => m.OrganizationId == organizationId && newIds.Contains(m.UserId)).ToListAsync();
                foreach (var member in members) member.IsTabHidden = false;
            }
            await dbContext.TaskAssignments.AddRangeAsync(newIds.Select(id => new TaskAssignment { TaskId = taskId, UserId = id }));
            await dbContext.SaveChangesAsync();
        }

        public async Task ValidateChecklistEditAsync(int taskId, List<CheckListDto> items, string userId)
        {
            var existing = await dbContext.ChecklistItems.Where(c => c.TaskId == taskId).ToListAsync();
            var task = await dbContext.Tasks.Include(t => t.Organization).SingleAsync(t => t.Id == taskId);
            var admin = await (from ur in dbContext.UserRoles join role in dbContext.Roles on ur.RoleId equals role.Id
                               where ur.UserId == userId && role.Name == "Admin" select ur).AnyAsync();
            if (items.Where(i => i.Id != 0).GroupBy(i => i.Id).Any(g => g.Count() > 1) || items.Any(i => i.Id != 0 && !existing.Any(e => e.Id == i.Id)))
                throw new TaskManagerBackend.Exceptions.BadRequestException("Invalid checklist item IDs.");
            if (items.Any(i => i.Id == 0 ? i.IsCompleted : existing.Single(e => e.Id == i.Id).IsCompleted != i.IsCompleted))
                throw new TaskManagerBackend.Exceptions.BadRequestException("Change checklist completion from the task checklist, where completion is confirmed and recorded.");
            if (existing.Any(e => e.IsCompleted && !items.Any(i => i.Id == e.Id) && e.CompletedById != userId && task.Organization?.OwnerId != userId && !admin))
                throw new TaskManagerBackend.Exceptions.ForbiddenException("You cannot remove a completed checklist item checked by another person.");
        }

        public async Task UpdateTaskChecklistItemsAsync(int taskId, List<CheckListDto> checklistItems)
        {
            var existing = await dbContext.ChecklistItems.Where(c => c.TaskId == taskId).ToListAsync();
            dbContext.ChecklistItems.RemoveRange(existing.Where(e => !checklistItems.Any(i => i.Id == e.Id)));
            foreach (var item in checklistItems)
            {
                if (item.Id == 0) dbContext.ChecklistItems.Add(new CheckList { TaskId = taskId, Description = item.Description });
                else { var entity = existing.Single(e => e.Id == item.Id); entity.Description = item.Description; entity.Version++; }
            }
            await dbContext.SaveChangesAsync();
        }
    }
}
