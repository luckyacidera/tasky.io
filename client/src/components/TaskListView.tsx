import { confirmAction } from '../utils/feedback';
import { Link } from 'react-router-dom';
import { Edit2, Trash2, ArrowUpRight } from 'react-feather';
import axios from 'axios';
import type { Task } from '../interfaces/task';
import { useAuth } from '../context/AuthContext';
import { TaskService } from '../services/taskServices';
import '../styles/TaskTable.css';

type Props = {
  tasks: Task[];
  onDelete?: (taskId: number) => void;
  showToast: (message: string, type: 'success' | 'error') => void;
};
const dateLabel = (value?: string) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? '—' : new Intl.DateTimeFormat('en-PH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Manila' }).format(date);
};

export default function TaskListView({ tasks, onDelete, showToast }: Props) {
  const { user, role } = useAuth();
  const onRemove = async (task: Task) => {
    if (!await confirmAction(`Delete “${task.title}”? This action cannot be undone.`)) return;
    try {
      await TaskService.deleteTask(task.id);
      showToast('Task deleted', 'success');
      onDelete?.(task.id);
    } catch (error: unknown) {
      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
      showToast(status === 403 ? 'You cannot delete this task' : 'Could not delete task', 'error');
    }
  };

  return (
    <div className="tasky-table-scroll">
      <table className="tasky-data-table">
        <thead><tr><th>Task</th><th>Assignee</th><th>Priority</th><th>Status</th><th>Due date</th><th className="tasky-actions-head">Actions</th></tr></thead>
        <tbody>{tasks.map(task => {
          const canEdit = task.createdById === user?.id;
          const canDelete = canEdit || role === 'admin';
          const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status?.name !== 'Done';
          return <tr key={task.id}>
            <td><Link to={`/tasks/${task.id}`} className="tasky-row-title">{task.title} <ArrowUpRight size={13}/></Link><span className="tasky-row-subtitle">{task.category?.name || 'Uncategorized'}</span></td>
            <td><span className="tasky-cell-person">{task.assignedUsers.length ? task.assignedUsers.map(u => u.fullName).join(', ') : 'Unassigned'}</span></td>
            <td><span className="tasky-priority-label">{task.priority?.name || '—'}</span></td>
            <td><span className={`tasky-status-label${task.status?.name === 'Done' ? ' is-done' : ''}`}><span className="tasky-status-dot"/>{task.status?.name || 'Unknown'}</span></td>
            <td><span className={overdue ? 'tasky-overdue' : 'tasky-date'}>{dateLabel(task.dueDate)}</span></td>
            <td className="tasky-row-actions">
              {canEdit && <Link to={`/tasks/${task.id}/edit`} aria-label={`Edit ${task.title}`} title="Edit task"><Edit2 size={15}/></Link>}
              {canDelete && <button type="button" aria-label={`Delete ${task.title}`} title="Delete task" onClick={() => void onRemove(task)}><Trash2 size={15}/></button>}
            </td>
          </tr>;
        })}</tbody>
      </table>
    </div>
  );
}
