import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, RefreshCw, CheckCircle, Clock, AlertCircle, Users } from 'react-feather';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { TaskService } from '../services/taskServices';
import { createSampleTasks } from '../services/sampleTasks';
import { confirmAction, notify } from '../utils/feedback';
import type { Task } from '../interfaces/task';
import '../styles/Dashboard.css';
import '../styles/AdminDashboard.css';
const colors = ['#7952c8', '#079eb4', '#168663', '#d39b26'];
const statusOrder = ['To Do', 'In Progress', 'Done', 'On Hold'];
const statusColor = (name: string) => colors[Math.max(0, statusOrder.indexOf(name))];
const done = (task: Task) => /^(done|completed)$/i.test(task.status?.name || '');
export default function AdminDashboard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [seeding, setSeeding] = useState(false);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const first = await TaskService.getAllTasks({ pageSize: 200, page: 1 });
      const all = [...first.items];
      for (let page = 2; page <= first.totalPages; page++) all.push(...(await TaskService.getAllTasks({ pageSize: 200, page })).items);
      setTasks([...new Map(all.map(task => [task.id, task])).values()]);
    } catch { setError('Unable to load workspace analytics. Please retry.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const stats = useMemo(() => {
    const now = Date.now();
    const open = tasks.filter(task => !done(task));
    const completed = tasks.filter(done).length;
    const dueSoon = open.filter(task => task.dueDate && +new Date(task.dueDate) >= now && +new Date(task.dueDate) <= now + 7 * 86400000).length;
    const overdue = open.filter(task => task.dueDate && +new Date(task.dueDate) < now);
    const unassigned = open.filter(task => !task.assignedUsers.length).length;
    const status = [...new Set(tasks.map(task => task.status?.name || 'Unknown'))].sort((a,b) => (statusOrder.indexOf(a) < 0 ? 99 : statusOrder.indexOf(a)) - (statusOrder.indexOf(b) < 0 ? 99 : statusOrder.indexOf(b))).map(name => ({ name, value: tasks.filter(task => (task.status?.name || 'Unknown') === name).length }));
    const people = new Map(open.flatMap(task => task.assignedUsers.map(user => [user.userId, user.fullName] as const)));
    const workload = [...people].map(([id, name]) => ({ name, tasks: open.filter(task => task.assignedUsers.some(user => user.userId === id)).length })).sort((a,b) => b.tasks-a.tasks).slice(0,6);
    const schedule = Array.from({length:7}, (_,index) => {
      const date = new Date(); date.setDate(date.getDate() + index); date.setHours(0,0,0,0);
      const end = new Date(date); end.setDate(end.getDate()+1);
      return { name: date.toLocaleDateString('en-SG',{weekday:'short'}), tasks: open.filter(task => task.dueDate && +new Date(task.dueDate) >= +date && +new Date(task.dueDate) < +end).length };
    });
    return { completed, dueSoon, overdue, unassigned, status, workload, schedule };
  }, [tasks]);
  async function seed() {
    if (!await confirmAction('Add 12 clearly labeled sample tasks to this workspace? They can be edited or deleted like regular tasks.', { title: 'Add sample tasks?', confirmLabel: 'Add 12 tasks', tone: 'primary' })) return;
    setSeeding(true);
    try { const count = await createSampleTasks(); notify(`${count} sample tasks created.`); await load(); }
    catch (reason) { notify(reason instanceof Error ? reason.message : 'Sample setup failed.', 'error'); await load(); }
    finally { setSeeding(false); }
  }
  const rate = tasks.length ? Math.round(stats.completed/tasks.length*100) : 0;
  return <div className="tasky-dashboard tasky-admin-dashboard">
    <div className="tasky-page-head"><div><h1>Workspace overview</h1><p>Spot bottlenecks, balance assignments, and keep work moving.</p></div><div className="tasky-admin-actions"><button onClick={() => void seed()} disabled={seeding || loading}>{seeding ? 'Adding samples…' : 'Add sample tasks'}</button><Link className="tasky-button-primary" to="/tasks/new"><Plus size={15}/> New task</Link></div></div>
    {error ? <div className="tasky-error" role="alert">{error} <button onClick={() => void load()}>Retry</button></div> : <>
    <div className="tasky-admin-summary"><span>{loading ? 'Loading workspace…' : `${tasks.length} tasks across the workspace`}</span><button disabled={loading} onClick={() => void load()}><RefreshCw size={13}/> Refresh</button></div>
    <div className="tasky-admin-kpis">{[
      { label:'Completion rate', value:`${rate}%`, detail:`${stats.completed} of ${tasks.length} tasks completed`, Icon:CheckCircle, tone:'green' },
      { label:'Overdue tasks', value:stats.overdue.length, detail:'Open tasks past their deadline', Icon:AlertCircle, tone:'rose' },
      { label:'Due in 7 days', value:stats.dueSoon, detail:'Open tasks due within the next week', Icon:Clock, tone:'cyan' },
      { label:'Needs an owner', value:stats.unassigned, detail:'Open tasks with no assignee', Icon:Users, tone:'purple' },
    ].map(({label,value,detail,Icon,tone}) => <section className={`tasky-admin-kpi ${tone}`} key={label}><div><span>{label}</span><Icon size={18}/></div><strong>{loading ? '—' : value}</strong><small>{detail}</small></section>)}</div>
    <div className="tasky-admin-charts">
      <section className="tasky-dashboard-section"><div className="tasky-section-head"><div><h2>Task status</h2><p>How work is distributed across stages</p></div></div>{tasks.length ? <><div className="tasky-chart" role="img" aria-label={stats.status.map(item=>`${item.name}: ${item.value}`).join(', ')}><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={stats.status} dataKey="value" nameKey="name" innerRadius={65} outerRadius={90} paddingAngle={3} stroke="none" isAnimationActive={false}>{stats.status.map(item=><Cell key={item.name} fill={statusColor(item.name)}/>)}</Pie><Tooltip cursor={false} contentStyle={{background:'var(--surface)',borderColor:'var(--border)',borderRadius:6,color:'var(--text)'}}/></PieChart></ResponsiveContainer></div><div className="tasky-chart-legend">{stats.status.map(item=><span key={item.name}><i style={{background:statusColor(item.name)}}/>{item.name}<strong>{item.value}</strong></span>)}</div></> : <p className="tasky-empty">{loading ? 'Loading…' : 'Create tasks to see their status distribution.'}</p>}</section>
      <section className="tasky-dashboard-section"><div className="tasky-section-head"><div><h2>Upcoming workload</h2><p>Open tasks due each day over the next week</p></div></div><div className="tasky-chart" role="img" aria-label={stats.schedule.map(item=>`${item.name}: ${item.tasks} tasks`).join(', ')}><ResponsiveContainer width="100%" height="100%"><BarChart data={stats.schedule}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)"/><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill:'var(--text-muted)',fontSize:11}}/><YAxis allowDecimals={false} axisLine={false} tickLine={false} width={25} tick={{fill:'var(--text-muted)',fontSize:11}}/><Tooltip cursor={false} contentStyle={{background:'var(--surface)',borderColor:'var(--border)',borderRadius:6,color:'var(--text)'}}/><Bar isAnimationActive={false} dataKey="tasks" name="Open tasks" fill="#079eb4" radius={[4,4,0,0]} maxBarSize={32}/></BarChart></ResponsiveContainer></div></section>
      <section className="tasky-dashboard-section"><div className="tasky-section-head"><div><h2>Team workload</h2><p>Open assignments per person · up to six busiest members</p></div></div>{stats.workload.length ? <div className="tasky-chart" role="img" aria-label={stats.workload.map(item=>`${item.name}: ${item.tasks}`).join(', ')}><ResponsiveContainer width="100%" height="100%"><BarChart data={stats.workload} layout="vertical" margin={{left:10,right:20}}><XAxis type="number" allowDecimals={false} hide/><YAxis dataKey="name" type="category" width={115} axisLine={false} tickLine={false} tick={{fill:'var(--text-muted)',fontSize:11}}/><Tooltip cursor={false} contentStyle={{background:'var(--surface)',borderColor:'var(--border)',borderRadius:6,color:'var(--text)'}}/><Bar isAnimationActive={false} dataKey="tasks" name="Open assignments" fill="#7952c8" radius={[0,4,4,0]} maxBarSize={22}/></BarChart></ResponsiveContainer></div> : <p className="tasky-empty">No open assignments yet.</p>}</section>
      <section className="tasky-dashboard-section"><div className="tasky-section-head"><div><h2>Needs attention</h2><p>Overdue work, ordered by deadline</p></div><Link to="/tasks">All tasks</Link></div>{stats.overdue.length ? [...stats.overdue].sort((a,b)=>+new Date(a.dueDate)-+new Date(b.dueDate)).slice(0,5).map(task=><Link className="tasky-deadline-row" to={`/tasks/${task.id}`} key={task.id}><span className="tasky-deadline-title"><strong>{task.title}</strong><small>{task.assignedUsers.map(user=>user.fullName).join(', ') || 'Unassigned'}</small></span><time>{new Date(task.dueDate).toLocaleDateString('en-SG',{month:'short',day:'numeric'})}</time></Link>) : <div className="tasky-admin-clear"><CheckCircle size={30}/><h3>No overdue tasks</h3><p>Keep an eye on upcoming deadlines to stay on track.</p></div>}</section>
    </div></>}
  </div>;
}
