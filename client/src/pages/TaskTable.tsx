import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, List, Grid, Search, ArrowLeft, ArrowRight, Folder } from 'react-feather';
import TaskListView from '../components/TaskListView';
import TaskCardView from '../components/TaskCardView';
import useSearchFilters from '../hooks/useSearchFilter';
import { useTasks } from '../hooks/useTasks';
import OrganizationTabs from '../components/OrganizationTabs';
import useToast from '../hooks/useToast';
import { useAuth } from '../context/AuthContext';
import type { TaskFilterParams } from '../interfaces/task';
import '../styles/TaskTable.css';

import '../styles/Dashboard.css';

export default function TaskTable() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initial = useMemo<TaskFilterParams>(() => ({ search: searchParams.get('search') || '', organizationId: Number(searchParams.get('organizationId')) || undefined, pageSize: 12 }), []);
  const [view, setView] = useState<'list' | 'grid'>('grid');
  const { role } = useAuth();
  const organizationId = Number(searchParams.get('organizationId')) || undefined;
  useEffect(() => { if (filters.organizationId !== organizationId) updateFilters({ organizationId, page: 1 }); }, [organizationId]);
  const { showToast } = useToast();
  const { filters: options, loading: filtersLoading } = useSearchFilters();
  const { tasks, loading, error, pagination, filters, updateFilters, changePage, changePageSize, refreshTasks } = useTasks(initial);
  const urlSearch = searchParams.get('search') || '';
  useEffect(() => {
    if ((filters.search || '') !== urlSearch) updateFilters({ search: urlSearch });
    // Sync when global search navigation changes the URL while the task page is already open.
  }, [urlSearch]);
  const setFilter = (name: keyof TaskFilterParams, value: string) => {
    updateFilters({ [name]: value, page: 1 });
    const next = new URLSearchParams(searchParams);
    if (value) next.set(name, value); else next.delete(name);
    setSearchParams(next, { replace: true });
  };
  const selectChange = (name: keyof TaskFilterParams) => (e: ChangeEvent<HTMLSelectElement>) => setFilter(name, e.target.value);

  return <div className="tasky-tasks-page">
    <div className="tasky-page-head"><div><div className="tasky-eyebrow">WORKSPACE / TASKS</div><h1>All tasks</h1><p>Track assignments, priorities, and deadlines in one place.</p></div>
      <Link className="tasky-button-primary" to={organizationId ? `/tasks/new?organizationId=${organizationId}` : "/tasks/new"}><Plus size={15}/> New task</Link>
    </div>
    <OrganizationTabs selected={organizationId} onSelect={id=>{const next=new URLSearchParams(searchParams);if(id)next.set('organizationId',String(id));else next.delete('organizationId');setSearchParams(next);}}/>
    <div id="organization-tasks" role="tabpanel" aria-labelledby={`org-tab-${organizationId || 'all'}`}>
    <div className="tasky-task-toolbar">
      <div className="tasky-task-search"><Search size={16}/><input aria-label="Search task titles or assignees" placeholder="Search tasks or assignees" value={filters.search || ''} onChange={e => setFilter('search', e.target.value)}/></div>
      {role === 'admin' && <Link className="tasky-categories-link" to="/tasks/manageCategory"><Folder size={15}/> Categories</Link>}
      <div className="tasky-view-buttons" role="group" aria-label="Task view">
        <button type="button" className={view === 'list' ? 'selected' : ''} onClick={() => setView('list')} aria-pressed={view === 'list'} title="List view"><List size={17}/></button>
        <button type="button" className={view === 'grid' ? 'selected' : ''} onClick={() => setView('grid')} aria-pressed={view === 'grid'} title="Grid view"><Grid size={17}/></button>
      </div>
    </div>
    <div className="tasky-filter-row">

      {(['category','priority','status'] as const).map(key => <label key={key}><span>{key}</span><select disabled={filtersLoading} value={filters[key] || ''} onChange={selectChange(key)}><option value="">All {key === 'category' ? 'categories' : key === 'priority' ? 'priorities' : 'statuses'}</option>{options[key === 'category' ? 'categories' : key === 'priority' ? 'priorities' : 'statuses'].map(value => <option key={value} value={value}>{value}</option>)}</select></label>)}
      <label><span>Assignment</span><select value={filters.type || ''} onChange={selectChange('type')}><option value="">All tasks</option><option value="created">Created by me</option><option value="assigned">Assigned to me</option></select></label>
    </div>
    <div className="tasky-table-heading"><div><h2>Task directory</h2><p>{loading ? 'Loading…' : `${pagination.totalCount} ${pagination.totalCount === 1 ? 'task' : 'tasks'} found`}</p></div><label className="tasky-page-size">Rows<select aria-label="Rows per page" value={pagination.pageSize} onChange={e => changePageSize(Number(e.target.value))}>{[12,24,48,100,200].map(n => <option key={n} value={n}>{n}</option>)}</select></label></div>
    {error ? <div className="tasky-inline-message" role="alert">{error}. <button onClick={() => void refreshTasks()}>Retry</button></div> : loading ? <div className="tasky-list-skeleton">{Array.from({length:6},(_,i) => <div key={i}/>)}</div> : !tasks.length ? <div className="tasky-inline-message"><p>No tasks match these filters.</p><button onClick={() => { updateFilters({ search:'',category:'',status:'',priority:'',type:'' });setSearchParams(new URLSearchParams(),{replace:true});}}>Clear filters</button></div> : view === 'list' ? (
      <TaskListView tasks={tasks} showToast={showToast} onDelete={() => void refreshTasks()}/>
    ) : <TaskCardView tasks={tasks}/>}
    </div>
    <div className="tasky-pagination"><span>{pagination.totalCount ? `${(pagination.page - 1) * pagination.pageSize + 1}–${Math.min(pagination.page * pagination.pageSize, pagination.totalCount)} of ${pagination.totalCount}` : '0 tasks'}</span><div><button disabled={pagination.page <= 1} onClick={() => changePage(pagination.page - 1)} aria-label="Previous page"><ArrowLeft size={16}/></button><span>Page {pagination.page} of {Math.max(1,pagination.totalPages)}</span><button disabled={pagination.page >= pagination.totalPages} onClick={() => changePage(pagination.page + 1)} aria-label="Next page"><ArrowRight size={16}/></button></div></div>
  </div>;
}
