import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Copy, Plus, RefreshCw } from 'react-feather';
import axios from 'axios';
import api from '../api/api';
import { useTasks } from '../hooks/useTasks';
import { confirmAction, notify } from '../utils/feedback';
import type { OrganizationDetails } from '../interfaces/organization';
import type { TaskFilterParams } from '../interfaces/task';
import { useAuth } from '../context/AuthContext';
import TaskCardView from '../components/TaskCardView';
import '../styles/Dashboard.css';
import '../styles/Organizations.css';
export default function OrganizationDetailsPage() {
  const { organizationId } = useParams();
  const id = Number(organizationId);
  const { role } = useAuth();
  const [details, setDetails] = useState<OrganizationDetails | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const initial = useMemo<TaskFilterParams>(()=>({organizationId:id,pageSize:6}),[id]);
  const { tasks, loading, error: taskError, pagination, updateFilters } = useTasks(initial);
  useEffect(()=>{updateFilters({organizationId:id,page:1});},[id]);
  const load = useCallback(async()=>{
    setDetails(null);setError('');
    if(!Number.isInteger(id)||id<1){setError('Organization not found.');return;}
    try{setDetails((await api.get(`/Organizations/${id}`)).data.data);}
    catch(reason){setError(axios.isAxiosError(reason)?reason.response?.data?.message||'Unable to load this organization.':'Unable to load this organization.');}
  },[id]);
  useEffect(()=>{void load();},[load]);
  async function rotate() {
    if(!await confirmAction('Refresh the invite code? The old code will stop working. Existing members will stay.',{title:'Refresh invite code?',confirmLabel:'Refresh code',tone:'primary'}))return;
    setBusy(true);
    try{const response=await api.post(`/Organizations/${id}/refresh-code`);setDetails(current=>current?{...current,inviteCode:response.data.data.inviteCode}:current);notify('Invite code refreshed. Existing members are unchanged.');}
    catch{notify('Unable to refresh the invite code.','error');}finally{setBusy(false);}
  }
  return <div className="tasky-org-detail-page">
    <Link className="tasky-org-back" to="/organizations"><ArrowLeft size={15}/> All organizations</Link>
    {error?<div className="tasky-error" role="alert">{error} <button onClick={()=>void load()}>Retry</button></div>:!details?<p>Loading organization…</p>:<>
      <div className="tasky-page-head"><div><h1>{details.name}</h1><p>{details.members.length} members · {details.isOwner?'You lead this organization':role==='admin'?'Administrator access':'You are a member'}</p></div>{details.isOwner&&<Link className="tasky-button-primary" to={`/tasks/new?organizationId=${id}`}><Plus size={15}/> New task</Link>}</div>
      <div className="tasky-org-detail-layout"><div><section className="tasky-org-section"><div className="tasky-section-head"><div><h2>Organization tasks</h2><p>{loading?'Loading tasks…':`${pagination.totalCount} tasks you can access`}</p></div><Link to={`/tasks?organizationId=${id}`}>View all <ArrowRight size={14}/></Link></div>{taskError?<p role="alert">Unable to load tasks.</p>:loading?<p>Loading tasks…</p>:tasks.length?<TaskCardView tasks={tasks}/>:<p className="tasky-org-empty">No tasks to show in this organization yet.</p>}</section></div>
      <aside>{details.isOwner&&<section className="tasky-org-section"><h2>Invite your team</h2><p>Share the current code to invite members. Refreshing it keeps existing members.</p><div className="tasky-org-invite"><div><label>Invite code</label><code>{details.inviteCode}</code></div><button aria-label="Copy invite code" onClick={()=>void navigator.clipboard.writeText(details.inviteCode||'').then(()=>notify('Invite code copied.')).catch(()=>notify('Unable to copy the code.','error'))}><Copy size={15}/></button></div><button className="tasky-org-quiet" disabled={busy} onClick={()=>void rotate()}><RefreshCw size={14}/> Refresh code</button></section>}
      <section className="tasky-org-section"><h2>Members ({details.members.length})</h2>{details.members.map(member=><div className="tasky-org-member" key={member.userId}><span>{member.name}</span><small>{member.userId===details.ownerId?'Team leader':member.isActive?'Member':'Inactive'}</small></div>)}</section></aside></div>
    </>}
  </div>;
}
