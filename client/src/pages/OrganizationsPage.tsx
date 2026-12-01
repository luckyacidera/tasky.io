import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { RefreshCw, ArrowRight, Shield } from 'react-feather';
import axios from 'axios';
import api from '../api/api';
import { useAuth } from '../context/AuthContext';
import { confirmAction, notify } from '../utils/feedback';
import type { LeaderApplication, OrganizationWorkspace } from '../interfaces/organization';
import '../styles/Dashboard.css';
import '../styles/Organizations.css';
const describe = (error: unknown) => axios.isAxiosError(error) ? error.response?.data?.message || 'Unable to complete the request.' : 'Unable to complete the request.';
export default function OrganizationsPage() {
  const { role } = useAuth();
  const [params, setParams] = useSearchParams();
  const [workspace, setWorkspace] = useState<OrganizationWorkspace | null>(null);
  const navigate = useNavigate();
  const applicationsTab = params.get('tab') === 'applications';
  const [applications, setApplications] = useState<LeaderApplication[]>([]);
  const [name, setName] = useState(''); const [code, setCode] = useState(''); const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const selected = params.get('id');
  const load = useCallback(async () => {
    try {
      const response = await api.get('/Organizations'); setWorkspace(response.data.data);
      if (role === 'admin') setApplications((await api.get('/Organizations/applications')).data.data);
      setError('');
    } catch (error) { setError(describe(error)); }
  }, [role]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if(selected) navigate(`/organizations/${selected}`, {replace:true}); }, [selected, navigate]);
  async function action(work: () => Promise<unknown>, success: string) {
    setBusy(true);
    try { await work(); notify(success); await load(); }
    catch (error) { notify(describe(error), 'error'); }
    finally { setBusy(false); }
  }
  async function create(event: FormEvent) { event.preventDefault(); await action(async()=>{const response=await api.post('/Organizations',{name});setName('');navigate(`/organizations/${response.data.data.id}`);}, 'Organization created.'); }
  async function join(event: FormEvent) { event.preventDefault(); await action(async()=>{const response=await api.post('/Organizations/join',{code});setCode('');navigate(`/organizations/${response.data.data.id}`);}, 'You joined the organization.'); }
  async function apply(event: FormEvent) { event.preventDefault(); await action(async()=>{await api.post('/Organizations/applications',{reason});setReason('');}, 'Application submitted for admin review.'); }
  async function decide(application: LeaderApplication, approve: boolean) {
    if (!await confirmAction(`${approve ? 'Approve' : 'Reject'} ${application.name}'s team leader application?${approve ? ' They will be able to create organizations.' : ''}`, { title: approve ? 'Approve team leader?' : 'Reject application?', confirmLabel: approve ? 'Approve' : 'Reject', tone: approve ? 'primary' : 'danger' })) return;
    await action(()=>api.post(`/Organizations/applications/${application.id}/decision`,{approve}), `Application ${approve ? 'approved' : 'rejected'}.`);
  }
  return <div className="tasky-organizations-page">
    <div className="tasky-page-head"><div><h1>Organizations</h1><p>Keep each team's tasks in its own space.</p></div><button className="tasky-org-quiet" onClick={()=>void load()} disabled={busy}><RefreshCw size={14}/> Refresh</button></div>
    {error && <div className="tasky-error" role="alert">{error} <button onClick={()=>void load()}>Retry</button></div>}
    <div className="tasky-org-page-tabs" role="tablist" aria-label="Organization workspace" onKeyDown={event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;const tabs=Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'));const active=tabs.indexOf(document.activeElement as HTMLButtonElement);const next=event.key==='Home'?0:event.key==='End'?1:(active+1)%2;event.preventDefault();tabs[next].focus();tabs[next].click();}}>
      <button id="organizations-tab" role="tab" aria-selected={!applicationsTab} aria-controls="organizations-panel" tabIndex={!applicationsTab?0:-1} onClick={()=>setParams({})}>Organizations <span>{workspace?.organizations.length || 0}</span></button>
      <button id="applications-tab" role="tab" aria-selected={applicationsTab} aria-controls="applications-panel" tabIndex={applicationsTab?0:-1} onClick={()=>setParams({tab:'applications'})}>Applications {role==='admin' && <span>{applications.filter(item=>item.status==='Pending').length}</span>}</button>
    </div>
    {!applicationsTab && <div id="organizations-panel" role="tabpanel" aria-labelledby="organizations-tab" className="tasky-org-layout"><div>
    <section className="tasky-org-section"><h2>{role==='admin'?'All organizations':'Your organizations'}</h2>{workspace ? workspace.organizations.length ? <div className="tasky-org-table-scroll"><table className="tasky-org-table"><thead><tr><th>Organization</th><th>Members</th><th>Open tasks</th><th>Your role</th><th aria-label="Open organization"></th></tr></thead><tbody>{workspace.organizations.map(org=><tr key={org.id} onClick={event=>{if(!(event.target as HTMLElement).closest('a'))navigate(`/organizations/${org.id}`);}}><td><a href={`/organizations/${org.id}`} onClick={event=>{if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&event.button===0){event.preventDefault();navigate(`/organizations/${org.id}`);}}} className="tasky-org-table-name"><span className="tasky-org-mark">{org.name.replace(/^\[Sample\]\s*/,'').split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase()}</span><strong>{org.name}</strong></a></td><td>{org.memberCount}</td><td>{org.openTaskCount}</td><td><span className="tasky-org-table-role">{org.isOwner?'Leader':role==='admin'?'Admin':'Member'}</span></td><td><ArrowRight size={15} aria-hidden="true"/></td></tr>)}</tbody></table></div> : <p className="tasky-org-empty">No organizations yet. Join with a code or apply to lead your own team.</p> : <p>Loading organizations…</p>}</section>
    </div><aside>
    <section className="tasky-org-section"><h2>Join an organization</h2><p>Ask your team leader for the latest invite code.</p><form onSubmit={join}><label htmlFor="org-code">Invite code</label><input id="org-code" required maxLength={32} value={code} onChange={event=>setCode(event.target.value)} placeholder="Paste your invite code"/><button disabled={busy} type="submit">Join organization</button></form></section>
    {workspace?.isTeamLeader && <section className="tasky-org-section"><h2>Create an organization</h2><p>Start a dedicated space for your team.</p><form onSubmit={create}><label htmlFor="org-name">Organization name</label><input id="org-name" required minLength={2} maxLength={100} value={name} onChange={event=>setName(event.target.value)} placeholder="e.g. Product team"/><button disabled={busy}>Create organization</button></form></section>}
    </aside></div>}
    {applicationsTab && <div id="applications-panel" role="tabpanel" aria-labelledby="applications-tab">
    {role==='admin' && <section className="tasky-org-section"><div className="tasky-section-head"><div><h2>Team leader applications</h2><p>Review requests before granting organization creation.</p></div><Shield size={18}/></div>{applications.length ? applications.map(application=><article className="tasky-org-application" key={application.id}><div><strong>{application.name}</strong><span className={`tasky-org-application-status ${application.status.toLowerCase()}`}>{application.status}</span></div><small>{application.email} · {new Date(application.appliedAt).toLocaleDateString('en-SG')}</small><p>{application.reason}</p>{application.status==='Pending' && <div className="tasky-org-review"><button disabled={busy} onClick={()=>void decide(application,false)}>Reject</button><button disabled={busy} onClick={()=>void decide(application,true)}>Approve application</button></div>}</article>) : <p className="tasky-org-empty">No applications to review.</p>}</section>}
    {!workspace?.isTeamLeader && workspace && <section className="tasky-org-section"><h2>Become a team leader</h2>{workspace.application?.status==='Pending' ? <p>Your application is pending admin review. You can join organizations while you wait.</p> : <><p>{workspace.application?.status==='Rejected' ? 'Your previous application was not approved. You can submit a new request.' : 'Apply to create organizations and invite your team.'}</p><form onSubmit={apply}><label htmlFor="leader-reason">Tell us about the team you want to lead</label><textarea id="leader-reason" required minLength={20} maxLength={1000} rows={4} value={reason} onChange={event=>setReason(event.target.value)} placeholder="Describe your team and how you plan to organize its work."/><button disabled={busy}>Submit application</button></form></>}</section>}
    {workspace?.isTeamLeader && role !== 'admin' && <section className="tasky-org-section"><h2>Team leader access approved</h2><p>You can create organizations from the Organizations tab.</p></section>}
    </div>}
  </div>;
}
