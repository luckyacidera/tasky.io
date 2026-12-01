import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Plus, Calendar, Check } from 'react-feather';
import { useTasks } from '../hooks/useTasks';
import type { Task, TaskFilterParams } from '../interfaces/task';
import '../styles/Dashboard.css';

const prettyDate = (date: string | undefined) => {
  if (!date) return 'No due date';
  const parsed = new Date(date);
  return Number.isNaN(parsed.valueOf()) ? 'No due date' : new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'Asia/Manila' }).format(parsed);
};
const isDone = (task: Task) => task.status?.name?.toLowerCase() === 'done';

export default function UserDashboard() {
  const initial = useMemo<TaskFilterParams>(() => ({ pageSize: 200 }), []);
  const { tasks, loading, error, pagination, refreshTasks } = useTasks(initial);
  const today = new Date();
  const { completed, active, overdue, upcoming, statuses } = useMemo(() => {
    const completed = tasks.filter(isDone).length;
    const active = tasks.filter(t => t.status?.name === 'In Progress').length;
    const overdue = tasks.filter(t => !isDone(t) && t.dueDate && new Date(t.dueDate) < new Date()).length;
    const upcoming = tasks.filter(t => !isDone(t) && t.dueDate && new Date(t.dueDate) >= new Date())
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()).slice(0, 5);
    const statuses = ['To Do', 'In Progress', 'On Hold', 'Done'].map(name => ({
      name, count: tasks.filter(t => t.status?.name === name).length,
    }));
    return { completed, active, overdue, upcoming, statuses };
  }, [tasks]);
  const sampleLabel = pagination.totalCount > tasks.length ? `Based on the latest ${tasks.length} tasks` : 'Based on your current tasks';

  return (
    <div className="tasky-dashboard">
      <div className="tasky-page-head">
        <div><div className="tasky-eyebrow">WORKSPACE / OVERVIEW</div><h1>Overview</h1>
          <p>{new Intl.DateTimeFormat('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', timeZone: 'Asia/Manila' }).format(today)}</p></div>
        <Link className="tasky-button-primary" to="/tasks/new"><Plus size={15}/> New task</Link>
      </div>
      {error && <div className="tasky-error" role="alert">Unable to load tasks. {error} <button onClick={() => void refreshTasks()}>Try again</button></div>}
      <div className="tasky-metrics" aria-label="Task summary">
        {[
          { label: 'Total tasks', value: pagination.totalCount, detail: 'Across your workspace' },
          { label: 'In progress', value: active, detail: sampleLabel },
          { label: 'Overdue', value: overdue, detail: sampleLabel },
          { label: 'Completed', value: completed, detail: sampleLabel },
        ].map((item) => <div key={item.label} className="tasky-metric"><span>{item.label}</span><strong>{loading ? '—' : item.value}</strong><small>{item.detail}</small></div>)}
      </div>
      <div className="tasky-dashboard-grid">
        <section className="tasky-dashboard-section tasky-upcoming" aria-labelledby="upcoming-title">
          <div className="tasky-section-head"><div><h2 id="upcoming-title">Upcoming deadlines</h2><p>Tasks requiring attention, ordered by due date</p></div><Link to="/tasks">View all <ArrowUpRight size={14}/></Link></div>
          {loading ? <div className="tasky-skeleton-stack">{[1,2,3,4].map(n => <div key={n} className="tasky-skeleton-row"/>)}</div> : upcoming.length ? (
            <div className="tasky-deadline-list">{upcoming.map(task => (
              <Link to={`/tasks/${task.id}`} className="tasky-deadline-row" key={task.id}>
                <span className="tasky-task-check"><Check size={13}/></span>
                <span className="tasky-deadline-title"><strong>{task.title}</strong><small>{task.category?.name || 'Uncategorized'} · {task.priority?.name || 'No priority'}</small></span>
                <time dateTime={task.dueDate}><Calendar size={14}/>{prettyDate(task.dueDate)}</time>
              </Link>
            ))}</div>
          ) : <div className="tasky-empty"><p>No upcoming deadlines.</p><Link to="/tasks/new">Create a task</Link></div>}
        </section>
        <section className="tasky-dashboard-section tasky-status-section" aria-labelledby="status-title">
          <div className="tasky-section-head"><div><h2 id="status-title">Task progress</h2><p>{sampleLabel}</p></div></div>
          <div className="tasky-status-total">{loading ? '—' : tasks.length}<span>tasks in view</span></div>
          <div className="tasky-status-bars">{statuses.map(({ name, count }) => (
            <div className="tasky-status-line" key={name}>
              <div className="tasky-status-line-label"><span>{name}</span><span className="tasky-mono">{count}</span></div>
              <div className="tasky-bar-track"><div className={`tasky-bar-fill ${name === 'In Progress' ? 'accent' : ''}`} style={{ width: `${tasks.length ? (count / tasks.length) * 100 : 0}%` }} /></div>
            </div>
          ))}</div>
        </section>
      </div>
      <div className="tasky-recent-head"><h2>Recently created</h2><Link to="/tasks">Browse tasks <ArrowUpRight size={14}/></Link></div>
      <div className="tasky-recent-list">{loading ? <div className="tasky-skeleton-row"/> : tasks.length ? [...tasks].sort((a,b) => new Date(b.dateCreated).getTime() - new Date(a.dateCreated).getTime()).slice(0,4).map(task => (
        <Link to={`/tasks/${task.id}`} key={task.id} className="tasky-recent-row"><span className="tasky-recent-title">{task.title}</span><span>{task.category?.name}</span><span className="tasky-status-text">{task.status?.name}</span><ArrowUpRight size={15}/></Link>
      )) : <div className="tasky-empty"><p>No tasks yet.</p><Link to="/tasks/new">Create a task</Link></div>}</div>
    </div>
  );
}
