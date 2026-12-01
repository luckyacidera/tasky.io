import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Menu, Plus } from 'react-feather';

type Props = { onToggleSidebar: () => void; pathname: string };
const routeNames: [RegExp, string][] = [
  [/^\/dashboard/, 'Overview'], [/^\/tasks\/new/, 'New task'],
  [/^\/tasks\/\d+\/edit/, 'Edit task'], [/^\/tasks\/\d+/, 'Task details'],
  [/^\/tasks\/manageCategory/, 'Categories'], [/^\/tasks/, 'Tasks'],
  [/^\/organizations/, 'Organizations'], [/^\/users/, 'Team'], [/^\/account/, 'Account settings'],
  [/^\/admin-dashboard/, 'Overview'],
];

export default function TopNavbar({ onToggleSidebar, pathname }: Props) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const title = routeNames.find(([pattern]) => pattern.test(pathname))?.[1] || 'Workspace';
  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    navigate(`/tasks${query.trim() ? `?search=${encodeURIComponent(query.trim())}` : ''}`);
  };
  return (
    <header className="tasky-topbar">
      <div className="tasky-top-left">
        <button type="button" className="tasky-menu-toggle" aria-label="Open navigation" onClick={onToggleSidebar}><Menu size={19}/></button>
        <span className="tasky-breadcrumb">Workspace <span>/</span> <strong>{title}</strong></span>
      </div>
      <div className="tasky-top-actions">
        <form className="tasky-global-search" role="search" onSubmit={onSearch}>
          <Search size={16} aria-hidden="true"/><input aria-label="Search tasks" placeholder="Search tasks" value={query} onChange={e => setQuery(e.target.value)} />
          <kbd>↵</kbd>
        </form>
        <Link className="tasky-top-add" to="/tasks/new"><Plus size={16} /> <span>New task</span></Link>
      </div>
    </header>
  );
}
