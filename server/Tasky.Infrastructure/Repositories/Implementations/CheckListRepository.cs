using Microsoft.EntityFrameworkCore;
using TaskManagerBackend.Data;
using TaskManagerBackend.Models.Domain;
using TaskManagerBackend.Repositories.Interfaces;

namespace TaskManagerBackend.Repositories.Implementations
{
    public class CheckListRepository : ICheckListRepository
    {
        private readonly TaskDbContext _dbContext;
        public CheckListRepository(TaskDbContext dbContext)
        {
            _dbContext = dbContext;
        }

        public async Task<List<CheckList>> CreateCheckListAsync(List<CheckList> checkLists)
        {
            await _dbContext.ChecklistItems.AddRangeAsync(checkLists);
            await _dbContext.SaveChangesAsync();
            return checkLists;
        }

        public async Task<bool> DeleteCheckListAsync(CheckList checkList)
        {
            _dbContext.ChecklistItems.Remove(checkList);
            await _dbContext.SaveChangesAsync();
            return true;
        }

        public async Task<CheckList?> GetCheckListById(int checkListId) => await _dbContext.ChecklistItems.FirstOrDefaultAsync(c => c.Id == checkListId);

        public async Task<List<CheckList>> GetCheckListByTaskAsync(int taskId)
        {
            var checkList = await _dbContext.ChecklistItems
                .Where(c => c.TaskId == taskId)
                .OrderBy(c => c.Id)
                .ToListAsync();

            return checkList;
        }

        public async Task SetCompletionAsync(CheckList item, string userId, bool completed)
        {
            var person = await _dbContext.Users.SingleAsync(u => u.Id == userId);
            var affected = await _dbContext.ChecklistItems.Where(c => c.Id == item.Id && c.Version == item.Version)
                .ExecuteUpdateAsync(set => set.SetProperty(c => c.IsCompleted, completed)
                    .SetProperty(c => c.CompletedById, completed ? userId : null)
                    .SetProperty(c => c.CompletedByName, completed ? person.FirstName + " " + person.LastName : null)
                    .SetProperty(c => c.CompletedAt, completed ? (DateTime?)DateTime.UtcNow : null)
                    .SetProperty(c => c.Version, c => c.Version + 1));
            if (affected != 1) throw new TaskManagerBackend.Exceptions.ConflictException("This checklist item changed. Refresh the task and try again.");
        }

        public async Task<CheckList> UpdateCheckListAsync(CheckList checkList)
        {
            checkList.Version++;
            _dbContext.Update(checkList);
            await _dbContext.SaveChangesAsync();
            return checkList;
        }
    }
}
