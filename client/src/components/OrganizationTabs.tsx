import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Check, Plus, Search, Users, X } from 'react-feather';
import api from '../api/api';
import { notify } from '../utils/feedback';
import type { OrganizationSummary } from '../interfaces/organization';
import '../styles/OrganizationTabs.css';
type Props = { selected?: number; onSelect: (id?: number) => void };
export default function OrganizationTabs({ selected, onSelect }: Props) {
  const [organizations, setOrganizations] = useState<OrganizationSummary[]>([]);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState<number | null>(null);
  const [loaded, setLoaded] = useState(false);
  const picker = useRef<HTMLDivElement>(null);
  const plus = useRef<HTMLButtonElement>(null);
  const tablist = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const sequence = useRef(0);
  const load = useCallback(async () => {
    const request = ++sequence.current;
    try { const response = await api.get('/Organizations'); if (request === sequence.current) { setOrganizations(response.data.data.organizations); setError(''); setLoaded(true); } }
    catch { if (request === sequence.current) setError('Unable to load your organizations.'); }
  }, []);
  useEffect(() => {
    void load();
    const refresh = () => { if (document.visibilityState === 'visible') void load(); };
    const timer = setInterval(refresh, 15000);
    window.addEventListener('focus', refresh); document.addEventListener('visibilitychange', refresh);
    return () => { clearInterval(timer); clearTimeout(hoverTimer.current); window.removeEventListener('focus', refresh); document.removeEventListener('visibilitychange', refresh); sequence.current++; };
  }, [load]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!picker.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  // Opening an organization from its own page also restores its tab.
  useEffect(() => {
    if (selected && organizations.some(org => org.id === selected && org.isTabHidden)) {
      void api.patch(`/Organizations/${selected}/tab`, { hidden: false }).then(() => load()).catch(() => notify('Unable to restore the organization tab.', 'error'));
    }
  }, [selected, organizations, load]);
  async function setHidden(org: OrganizationSummary, hidden: boolean) {
    if (busy !== null) return;
    setBusy(org.id); sequence.current++;
    if (hidden && selected === org.id) onSelect(undefined);
    try {
      await api.patch(`/Organizations/${org.id}/tab`, { hidden });
      setOrganizations(items => items.map(item => item.id === org.id ? { ...item, isTabHidden: hidden } : item));
      if (!hidden) { onSelect(org.id); setOpen(false); setQuery(''); }
      else { tablist.current?.querySelector<HTMLButtonElement>('[role="tab"]')?.focus(); notify('Tab hidden. Your membership and tasks are unchanged.'); }
      await load();
    } catch { notify('Unable to update organization tabs. Please try again.', 'error'); await load(); }
    finally { setBusy(null); }
  }
  function keyDown(event: KeyboardEvent<HTMLButtonElement>, org?: OrganizationSummary) {
    if (event.key === 'Delete' && org) { event.preventDefault(); void setHidden(org, true); return; }
    if (!['ArrowRight','ArrowLeft','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const tabs = Array.from(tablist.current!.querySelectorAll<HTMLButtonElement>('[role="tab"]'));
    const current = tabs.indexOf(event.currentTarget);
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    tabs[next].focus(); tabs[next].click();
  }
  const visible = organizations.filter(org => !org.isTabHidden || selected === org.id);
  const matches = organizations.filter(org => org.name.toLowerCase().includes(query.toLowerCase()));
  return <div className="tasky-org-tabbar">
    <div className="tasky-organization-tabs" ref={tablist} role="tablist" aria-label="Task organization">
      <button type="button" id="org-tab-all" role="tab" aria-selected={!selected} aria-controls="organization-tasks" tabIndex={!selected ? 0 : -1} onKeyDown={event=>keyDown(event)} onClick={()=>onSelect(undefined)}>All tasks</button>
      {visible.map(org=><div className="tasky-org-tab-item" role="presentation" key={org.id}>
        <button type="button" id={`org-tab-${org.id}`} role="tab" aria-selected={selected === org.id} aria-controls="organization-tasks" aria-keyshortcuts="Delete" tabIndex={selected === org.id ? 0 : -1} onKeyDown={event=>keyDown(event,org)} onClick={()=>onSelect(org.id)}>{org.name}</button>
        <button className="tasky-org-tab-close" type="button" aria-label={`Hide ${org.name} tab`} title="Hide tab" disabled={busy !== null} onClick={()=>void setHidden(org,true)}><X size={13}/></button>
      </div>)}
    </div>
    <div className="tasky-org-tab-picker" ref={picker} onMouseEnter={()=>{clearTimeout(hoverTimer.current);setOpen(true);}} onMouseLeave={()=>{hoverTimer.current=setTimeout(()=>{if(!picker.current?.contains(document.activeElement))setOpen(false);},160);}} onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOpen(false);}} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();setOpen(false);plus.current?.focus();}}}>
      <button className="tasky-org-tab-add" ref={plus} type="button" aria-label="Add organization tab" aria-haspopup="dialog" aria-expanded={open} aria-controls="organization-tab-picker" onClick={()=>setOpen(true)} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();setOpen(true);}}}><Plus size={17}/></button>
      {open && <div className="tasky-org-tab-popover" id="organization-tab-picker" role="dialog" aria-label="Add organization tabs">
        <div className="tasky-org-picker-head"><strong>Your organizations</strong><p>Add a team to your task tabs.</p></div>
        <label className="tasky-org-picker-search"><Search size={14}/><input aria-label="Find an organization" placeholder="Find a team…" value={query} onChange={event=>setQuery(event.target.value)}/></label>
        {error ? <div className="tasky-org-picker-empty" role="alert">{error} <button onClick={()=>void load()}>Retry</button></div> : !loaded ? <p className="tasky-org-picker-empty">Loading teams…</p> : matches.length ? <div className="tasky-org-picker-list">{matches.map(org=><button className="tasky-org-picker-option" key={org.id} disabled={!org.isTabHidden || busy !== null} onClick={()=>void setHidden(org,false)} aria-label={`${org.isTabHidden ? 'Add' : 'Added'} ${org.name} tab`}><span className="tasky-org-picker-icon"><Users size={16}/></span><span><strong>{org.name}</strong><small>{org.memberCount} members · {org.openTaskCount} open {org.openTaskCount === 1 ? 'task' : 'tasks'}</small></span>{busy === org.id ? <small>Adding…</small> : org.isTabHidden ? <Plus size={15}/> : <Check size={15}/>}</button>)}</div> : <p className="tasky-org-picker-empty">{organizations.length ? 'No teams match your search.' : 'Join an organization to add its tab.'}</p>}
        <p className="tasky-org-picker-note">Hidden tabs return when a new task is assigned to you.</p>
      </div>}
    </div>
  </div>;
}
