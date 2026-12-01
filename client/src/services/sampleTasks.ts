import api from '../api/api';
import { TaskService } from './taskServices';
export async function createSampleTasks() {
  const existing = await TaskService.getAllTasks({ search: '[Sample] Design the homepage', pageSize: 1 });
  if (existing.totalCount) throw new Error('Sample tasks already exist. Remove them before adding another set.');
  let filters = (await api.get('/Category/filters')).data.data;
  if (!filters.categories.length) { await api.post('/Category', { name: 'Sample projects' }); filters = (await api.get('/Category/filters')).data.data; }
  const current = (await api.get('/User/CurrentUser')).data.data;
  const titles = ['Design the homepage', 'Write the launch announcement', 'Connect dashboard analytics', 'Review the product catalog', 'Plan the social campaign', 'Build account authentication', 'Test mobile navigation', 'Prepare onboarding guide', 'Audit accessibility', 'Review release checklist', 'Polish task search', 'Publish team guidelines'];
  let created = 0;
  try {
    for (const [index, title] of titles.entries()) {
      const dueDate = new Date(Date.now() + (index + 1) * 86400000).toISOString();
      const task = await TaskService.createFullTask({ title: `[Sample] ${title}`, description: 'Sample task for exploring Tasky. Review the brief, complete the checklist, and share the result with your team.', categoryId: filters.categories[index % filters.categories.length].id, priorityId: filters.priorities[index % filters.priorities.length].id, statusId: filters.statuses[index % filters.statuses.length].id, dueDate, assignedUserIds: index % 4 ? [current.id] : [] }, [{ description: 'Review the brief and requirements' }, { description: 'Create the first version' }, { description: 'Review and share the final result' }]);
      created++;
      for (const item of task.checklistItems.slice(0, /^(done|completed)$/i.test(task.status?.name || '') ? 3 : index % 3)) await api.patch(`/Checklist/${item.id}/toggle`);
    }
  } catch { throw new Error(`${created} sample tasks created before setup stopped. Review them before retrying.`); }
  return created;
}
