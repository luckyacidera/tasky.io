import { confirmAction, notify } from '../utils/feedback';
import { useState } from 'react';
import { Search, ArrowLeft, ArrowRight } from 'react-feather';
import useUsers from '../hooks/useUsers';
import { toggleUserStatus } from '../services/userService';
import '../styles/TaskTable.css';
import '../styles/TeamDashboard.css';

import '../styles/Dashboard.css';

export default function TeamDashboard() {
  const [filter, setFilter] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [working, setWorking] = useState<string | null>(null);
  const setFeedback = (message: string, type: 'success' | 'error' = 'success') => { if (message) notify(message, type); };
  const { data, loading, error, refetch } = useUsers(filter, page, 10, query);
  const users = data?.items || [];
  const totalPages = Math.max(1, Math.ceil((data?.totalCount || 0) / 10));

  async function switchStatus(id: string, active: boolean) {
    if (active && !await confirmAction('Deactivate this account? The user will be unable to sign in.')) return;
    setWorking(id);setFeedback('');
    try {
      const response = await toggleUserStatus(id);
      setFeedback(response.success ? 'Account status updated' : response.message || 'Unable to update account', response.success ? 'success' : 'error');
      await refetch();
    } catch { setFeedback('Unable to update account status', 'error'); }
    finally { setWorking(null); }
  }

  return <div className="tasky-team-page">
    <div className="tasky-page-head"><div><div className="tasky-eyebrow">WORKSPACE / TEAM</div><h1>Team members</h1><p>Review members and manage account access.</p></div></div>
    <div className="tasky-task-toolbar"><div className="tasky-task-search"><Search size={16}/><input placeholder="Search name or email" aria-label="Search team" value={query} onChange={e=>{setQuery(e.target.value);setPage(1);}}/></div>
      <label className="tasky-team-filter">Status <select aria-label="Filter by account status" value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}}><option value="">All members</option><option value="Active">Active</option><option value="Inactive">Inactive</option></select></label></div>

    {error && <p role="alert" className="tasky-team-feedback">{error} <button type="button" onClick={() => void refetch()}>Retry</button></p>}
    <div className="tasky-table-heading"><div><h2>Member directory</h2><p>{data?.totalCount || 0} total members</p></div></div>
    <div className="tasky-table-scroll"><table className="tasky-data-table tasky-member-table"><thead><tr><th>Member</th><th>Email</th><th>Assigned tasks</th><th>Status</th><th>Access</th></tr></thead><tbody>
      {loading ? <tr><td colSpan={5}>Loading members…</td></tr> : error ? <tr><td colSpan={5}>Member list unavailable.</td></tr> : users.length ? users.map(member => <tr key={member.id}>
        <td><strong>{member.firstName} {member.lastName}</strong></td><td>{member.email}</td>
        <td className="tasky-mono">{(member.taskStatusCounts || []).reduce((sum, entry)=>sum+entry.count,0)}</td>
        <td><span className="tasky-status-label"><span className={`tasky-status-dot ${member.isActive?'team-active':''}`}/>{member.isActive?'Active':'Inactive'}</span></td>
        <td><button className="tasky-team-toggle" disabled={working===member.id} onClick={()=>void switchStatus(member.id,member.isActive)}>{member.isActive?'Deactivate':'Activate'}</button></td>
      </tr>) : <tr><td colSpan={5}>No members match the current filters.</td></tr>}
    </tbody></table></div>
    <div className="tasky-pagination"><span>{data?.totalCount || 0} members</span><div><button disabled={page<=1} onClick={()=>setPage(p=>p-1)} aria-label="Previous page"><ArrowLeft size={16}/></button><span>Page {page} of {totalPages}</span><button disabled={page>=totalPages} onClick={()=>setPage(p=>p+1)} aria-label="Next page"><ArrowRight size={16}/></button></div></div>
  </div>;
}
