import { Link } from 'react-router-dom';
import { ArrowUpRight, Paperclip, Users } from 'react-feather';
import type { Task } from '../interfaces/task';
import '../styles/TaskCards.css';

type Props = { tasks: Task[] };
const dateLabel = (value?: string) => {
  if (!value) return 'Not set';
  const parsed = new Date(value);
  return Number.isNaN(parsed.valueOf()) ? 'Not set' : new Intl.DateTimeFormat('en-SG', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Singapore' }).format(parsed);
};
const statusTone = (name: string) => /complet|done/i.test(name) ? 'complete' : /progress/i.test(name) ? 'progress' : /pending|to do|not started/i.test(name) ? 'pending' : 'neutral';
const priorityTone = (name: string) => /high|urgent/i.test(name) ? 'high' : /medium|normal/i.test(name) ? 'medium' : /low/i.test(name) ? 'low' : 'neutral';
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase();
export default function TaskCardView({ tasks }: Props) {
  return <div className="tasky-card-grid">{tasks.map(task => {
    const total = task.checklistItems.length;
    const completed = task.checklistItems.filter(item => item.isCompleted).length;
    const progress = total ? Math.round(completed / total * 100) : 0;
    const status = task.status?.name || 'Unknown';
    const priority = task.priority?.name;
    const assignees = task.assignedUsers;
    return <Link to={`/tasks/${task.id}`} className={`tasky-task-card tasky-card-${statusTone(status)}`} key={task.id}>
      <div className="tasky-card-badges">
        <span className={`tasky-card-badge tasky-status-${statusTone(status)}`}>{status}</span>
        <span className={`tasky-card-badge tasky-priority-${priorityTone(priority || '')}`}>{priority ? `${priority} priority` : 'No priority'}</span>
        <ArrowUpRight className="tasky-card-open" size={16} aria-hidden="true"/>
      </div>
      <div className="tasky-card-work">
        <h3>{task.title}</h3><p>{task.description || 'No description provided.'}</p>
        <div className="tasky-task-card-progress"><div>Task done: <strong>{completed} / {total}</strong></div><div role="progressbar" aria-label={`Checklist for ${task.title}`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress}%` }}/></div></div>
      </div>
      <div className="tasky-card-dates"><div><span>Start date</span><time dateTime={task.dateCreated}>{dateLabel(task.dateCreated)}</time></div><div><span>Due date</span><time dateTime={task.dueDate || undefined}>{dateLabel(task.dueDate)}</time></div></div>
      <div className="tasky-task-card-foot">
        <div className="tasky-card-people" aria-label={assignees.length ? `Assigned to ${assignees.map(user => user.fullName).join(', ')}` : 'Unassigned'}>
          {assignees.slice(0, 3).map((user, index) => <span className={`tasky-card-avatar tasky-avatar-${index}`} key={user.userId} title={user.fullName}>{initials(user.fullName || user.email)}</span>)}
          {assignees.length > 3 && <span className="tasky-card-avatar tasky-avatar-more">+{assignees.length - 3}</span>}
          {!assignees.length && <span className="tasky-card-unassigned"><Users size={14}/> Unassigned</span>}
        </div>
        {task.attachments.length > 0 ? <span className="tasky-card-files" title={`${task.attachments.length} attachments`}><Paperclip size={14}/>{task.attachments.length}</span> : <span className="tasky-card-category">{task.organizationName || task.category?.name || 'Uncategorized'}</span>}
      </div>
    </Link>;
  })}</div>;
}
