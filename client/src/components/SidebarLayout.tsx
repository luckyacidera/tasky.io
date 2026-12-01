import { useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { CheckSquare, Grid, Users, Settings, Folder, LogOut, Menu, X, Plus } from 'react-feather';
import BrandLogo from './BrandLogo';
import TopNavbar from './TopNavbar';
import { useAuth } from '../context/AuthContext';
import '../styles/SidebarLayout.css';

const links = [
  { to: '/dashboard', label: 'Overview', Icon: Grid, roles: ['admin', 'user'] },
  { to: '/tasks', label: 'All tasks', Icon: CheckSquare, roles: ['admin', 'user'] },
  { to: '/organizations', label: 'Organizations', Icon: Folder, roles: ['admin', 'user'] },
  { to: '/users', label: 'Team', Icon: Users, roles: ['admin'] },
  { to: '/tasks/manageCategory', label: 'Categories', Icon: Folder, roles: ['admin'] },
  { to: '/account', label: 'Account settings', Icon: Settings, roles: ['admin', 'user'] },
];

export default function SidebarLayout() {
  const [isOpen, setOpen] = useState(false);
  const { user, role, isAuthenticated, logout, loading } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  if (loading) return <div className="app-auth-loading">Loading workspace…</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Account';
  const initials = `${user?.firstName?.[0] || ''}${user?.lastName?.[0] || ''}`.toUpperCase() || 'T';
  const signOut = async () => { await logout(); navigate('/login', { replace: true }); };

  return (
    <div className="tasky-shell">
      <aside className={`tasky-sidebar${isOpen ? ' tasky-sidebar-open' : ''}`} aria-label="Primary navigation">
        <div className="tasky-brand"><BrandLogo/><span>tasky</span>
          <button className="tasky-sidebar-close" aria-label="Close navigation" onClick={() => setOpen(false)}><X size={19} /></button>
        </div>
        <div className="tasky-sidebar-section">WORKSPACE</div>
        <nav className="tasky-nav">
          {links.filter(link => role && link.roles.includes(role)).map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} end={to === '/tasks' || to === '/dashboard'}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `tasky-nav-link${isActive ? ' active' : ''}`}>
              <Icon size={18} strokeWidth={1.7} />{label}
            </NavLink>
          ))}
        </nav>
        <div className="tasky-sidebar-bottom">
          <Link className="tasky-new-task" to="/tasks/new" onClick={() => setOpen(false)}><Plus size={16} /> New task</Link>
          <div className="tasky-account-row"><span className="tasky-avatar" aria-hidden="true">{initials}</span>
            <span className="tasky-account-info"><strong>{fullName}</strong><small>{role === 'admin' ? 'Administrator' : 'Member'}</small></span>
            <button className="tasky-signout" onClick={signOut} title="Sign out" aria-label="Sign out"><LogOut size={17}/></button>
          </div>
        </div>
      </aside>
      {isOpen && <button className="tasky-mobile-overlay" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <div className="tasky-content">
        <TopNavbar onToggleSidebar={() => setOpen(v => !v)} pathname={pathname} />
        <main id="main-content" className="tasky-main"><Outlet /></main>
      </div>
      <button className="tasky-floating-menu" aria-label="Open navigation" onClick={() => setOpen(true)}><Menu size={19}/></button>
    </div>
  );
}
