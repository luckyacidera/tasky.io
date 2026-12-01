import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, Paperclip, Save } from 'react-feather';
import axios from 'axios';
import api from '../api/api';
import { notify } from '../utils/feedback';
import type { OrganizationSummary, OrganizationDetails } from '../interfaces/organization';
import { TaskService } from '../services/taskServices';
import { getUsers } from '../services/userService';
import useCategoryFilter from '../hooks/useCategoryFilter';
import { useAuth } from '../context/AuthContext';
import type { Attachment, TaskCreateDto, TaskUpdateDto } from '../interfaces/task';
import type { User } from '../interfaces/user';
import '../styles/Dashboard.css';
import '../styles/TaskForm.css';

type ChecklistRow = { id: number; description: string; isCompleted: boolean };
type FormValues = {
  title: string; description: string; categoryId: string; priorityId: string;
  statusId: string; dueDate: string; assignedUserIds: string[]; checklistItems: ChecklistRow[];
};
type Member = { id: string; name: string };
const emptyForm: FormValues = {
  title: '', description: '', categoryId: '', priorityId: '', statusId: '',
  dueDate: '', assignedUserIds: [], checklistItems: [],
};
function localInputDate(value: string | undefined) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return '';
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
function describeError(reason: unknown) {
  if (axios.isAxiosError<{message?: string; error?: string; errors?: string[]}>(reason)) {
    return reason.response?.data?.errors?.join('. ') || reason.response?.data?.message || reason.response?.data?.error || 'The server rejected this request.';
  }
  return reason instanceof Error ? reason.message : 'An unexpected error occurred.';
}

export default function TaskFormPage({ mode }: { mode: 'create' | 'edit' }) {
  const { taskId } = useParams<{ taskId: string }>();
  const [searchParams] = useSearchParams();
  const [organizationId, setOrganizationId] = useState<number | null>(Number(searchParams.get('organizationId')) || null);
  const [organizations, setOrganizations] = useState<OrganizationSummary[]>([]);
  const [organizationMembers, setOrganizationMembers] = useState<OrganizationDetails['members']>([]);
  const [organizationLoading, setOrganizationLoading] = useState(false);
  const isEdit = mode === 'edit';
  const navigate = useNavigate();
  const { user } = useAuth();
  const { filters, loading: filtersLoading, error: filterError } = useCategoryFilter();
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [members, setMembers] = useState<Member[]>([]);
  const [memberError, setMemberError] = useState('');
  const [editingLoading, setEditingLoading] = useState(isEdit);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [removedIds, setRemovedIds] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [canEdit, setCanEdit] = useState(true);
  useEffect(() => { api.get('/Organizations').then(response => setOrganizations(response.data.data.organizations.filter((org: OrganizationSummary) => org.isOwner))).catch(() => setMemberError('Unable to load organizations. Refresh the page to retry.')); }, []);
  useEffect(() => {
    setOrganizationMembers([]);
    if (!organizationId) return;
    let alive = true; setOrganizationLoading(true);
    api.get(`/Organizations/${organizationId}`).then(response => { if (alive) setOrganizationMembers(response.data.data.members); }).catch(() => { if (alive) setMemberError('Unable to load organization members.'); }).finally(() => { if (alive) setOrganizationLoading(false); });
    return () => { alive = false; };
  }, [organizationId]);

  useEffect(() => {
    let alive = true;
    getUsers(true, 1, 200)
      .then(data => {
        if (alive) setMembers(data.items.map((member: User) => ({ id: member.id, name: `${member.firstName} ${member.lastName}` })));
      })
      .catch(() => { if (alive) setMemberError('The member list is unavailable. Retry by refreshing this page.'); });
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (!isEdit) return;
    const id = Number(taskId);
    if (!Number.isInteger(id) || id < 1) { setError('Invalid task ID.'); setEditingLoading(false); return; }
    let alive = true;
    TaskService.getTaskById(id)
      .then(task => {
        if (!alive) return;
        setOrganizationId(task.organizationId || null);
        setCanEdit(task.createdById === user?.id);
        setForm({
          title: task.title, description: task.description || '',
          categoryId: String(task.categoryId), priorityId: String(task.priorityId),
          statusId: String(task.statusId), dueDate: localInputDate(task.dueDate),
          assignedUserIds: task.assignedUsers.map(member => member.userId),
          checklistItems: task.checklistItems.map(row => ({ ...row })),
        });
        setAttachments(task.attachments ?? []);
      })
      .catch(reason => { if (alive) setError(describeError(reason)); })
      .finally(() => { if (alive) setEditingLoading(false); });
    return () => { alive = false; };
  }, [isEdit, taskId, user?.id]);

  const update = <K extends keyof FormValues>(key: K, value: FormValues[K]) => setForm(current => ({ ...current, [key]: value }));
  const updateChecklist = (index: number, value: string) => setForm(current => ({
    ...current,
    checklistItems: current.checklistItems.map((item, position) => position === index ? { ...item, description: value } : item),
  }));
  const toggleMember = (id: string) => setForm(current => ({ ...current, assignedUserIds: current.assignedUserIds.includes(id)
    ? current.assignedUserIds.filter(value => value !== id) : [...current.assignedUserIds, id] }));
  const fileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const incoming = Array.from(event.target.files ?? []);
    const invalid = incoming.find(file => file.size > 10 * 1024 * 1024 || !/\.(jpe?g|png|pdf|docx|xlsx|pptx)$/i.test(file.name));
    if (invalid) { setError(`Unsupported file or over 10 MB: ${invalid.name}`); event.target.value = ''; return; }
    setFiles(current => [...current, ...incoming]); event.target.value = '';
  };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    if (!form.title.trim() || !form.categoryId || !form.priorityId || !form.statusId) { setError('Complete the required task fields.'); return; }
    if (!form.assignedUserIds.length) { setError('Select at least one team member.'); return; }
    if (form.checklistItems.some(item => item.description.trim().length < 3)) { setError('Checklist entries must contain at least 3 characters.'); return; }
    const dueDate = form.dueDate ? new Date(form.dueDate).toISOString() : undefined;
    if (!isEdit && dueDate && new Date(dueDate).getTime() <= Date.now()) { setError('Choose a future due date.'); return; }
    const common: TaskCreateDto = {
      title: form.title.trim(), description: form.description.trim(),
      categoryId: Number(form.categoryId), priorityId: Number(form.priorityId), statusId: Number(form.statusId),
      assignedUserIds: form.assignedUserIds, organizationId,
      ...(dueDate ? { dueDate } : {}),
    };
    setSaving(true);
    try {
      if (!isEdit) {
        const task = await TaskService.createFullTask(common, form.checklistItems, files);
        notify('Task created.');
        navigate(`/tasks/${task.id}`, { replace: true });
      } else {
        const id = Number(taskId);
        const payload: TaskUpdateDto = {
          ...common, id, checklistItems: form.checklistItems.map(item => ({ ...item, description: item.description.trim() })),
        };
        const task = await TaskService.updateTask(id, payload, form.checklistItems);
        for (const file of files) await TaskService.uploadAttachment(task.id, file);
        for (const attachmentId of removedIds) await TaskService.deleteAttachment(attachmentId);
        notify('Task saved.');
        navigate(`/tasks/${id}`, { replace: true });
      }
    } catch (reason) { setError(`${describeError(reason)} Changes may have been partially saved. Check the task before retrying.`); }
    finally { setSaving(false); }
  }
  const availableMembers = organizationId ? organizationMembers.filter(member=>member.isActive).map(member=>({id:member.userId,name:member.name})) : members;
  const visibleMembers = availableMembers.filter(member => member.name.toLowerCase().includes(search.toLowerCase()));
  const title = isEdit ? 'Edit task' : 'Create task';
  return <div className="tasky-editor-page">
    <div className="tasky-page-head"><div><div className="tasky-eyebrow">WORKSPACE / TASKS / {isEdit ? 'EDIT' : 'NEW'}</div><h1>{title}</h1><p>{isEdit ? 'Update the task details, people, and files.' : 'Define the work, set a deadline, and assign responsibility.'}</p></div><Link to={isEdit ? `/tasks/${taskId}` : '/tasks'} className="tasky-editor-back"><ArrowLeft size={15}/> Back</Link></div>
    {(error || filterError || memberError) && <div role="alert" className="tasky-editor-alert">{error || filterError || memberError}</div>}
    {editingLoading ? <div className="tasky-editor-skeleton"><div/><div/><div/><div/></div> : !canEdit ? <div className="tasky-editor-alert">Only the task creator can edit task details. <Link to={`/tasks/${taskId}`}>View task</Link>.</div> :
      <form className="tasky-editor-grid" onSubmit={submit}>
        <div className="tasky-editor-main">
          <section className="tasky-editor-section"><div className="tasky-editor-section-head"><h2>Task details</h2><p>Give the task a clear name and context.</p></div>
            <label htmlFor="task-title">Task title <span>*</span></label><input id="task-title" required maxLength={100} autoFocus value={form.title} onChange={e=>update('title',e.target.value)} placeholder="e.g. Review the sprint backlog"/>
            <label htmlFor="task-description">Description</label><textarea id="task-description" rows={5} maxLength={1000} value={form.description} onChange={e=>update('description',e.target.value)} placeholder="What needs to be done?"/>
          </section>
          <section className="tasky-editor-section"><div className="tasky-editor-section-head"><h2>Checklist</h2><p>Break down the steps required to finish.</p></div>
            <div className="tasky-editor-checklist">{form.checklistItems.map((item,index)=><div className="tasky-editor-checkrow" key={index}>
              <span className="tasky-editor-check-index">{String(index+1).padStart(2,'0')}</span><input aria-label={`Checklist item ${index+1}`} minLength={3} value={item.description} onChange={e=>updateChecklist(index,e.target.value)} placeholder="Add a step"/>
              <button type="button" aria-label={`Remove checklist item ${index+1}`} title="Remove step" onClick={()=>update('checklistItems',form.checklistItems.filter((_,position)=>position!==index))}><Trash2 size={16}/></button>
            </div>)}</div><button type="button" className="tasky-editor-quiet" onClick={()=>update('checklistItems',[...form.checklistItems,{id:0,description:'',isCompleted:false}])}><Plus size={15}/> Add a step</button>
          </section>
          <section className="tasky-editor-section"><div className="tasky-editor-section-head"><h2>Attachments</h2><p>PDFs, images, or Office documents, up to 10 MB each.</p></div>
            {attachments.filter(item=>!removedIds.includes(item.id)).map(item=><div key={item.id} className="tasky-editor-file"><Paperclip size={15}/><span>{item.fileName}{item.fileExtension}</span><button type="button" aria-label={`Remove ${item.fileName}`} onClick={()=>setRemovedIds(ids=>[...ids,item.id])}><Trash2 size={15}/></button></div>)}
            {files.map((file,index)=><div key={`${file.name}-${index}`} className="tasky-editor-file"><Paperclip size={15}/><span>{file.name}</span><button type="button" aria-label={`Remove ${file.name}`} onClick={()=>setFiles(items=>items.filter((_,position)=>position!==index))}><Trash2 size={15}/></button></div>)}
            <label className="tasky-editor-upload" htmlFor="task-files"><Paperclip size={16}/> Choose files<input type="file" multiple id="task-files" accept=".jpg,.jpeg,.png,.pdf,.docx,.xlsx,.pptx" onChange={fileChange}/></label>
          </section>
        </div>
        <aside className="tasky-editor-side">
          <section className="tasky-editor-section"><div className="tasky-editor-section-head"><h2>Organization</h2><p>Classification and scheduling.</p></div>
            <label htmlFor="task-organization">Team organization</label><select id="task-organization" disabled={isEdit} value={organizationId || ''} onChange={event=>{setOrganizationId(Number(event.target.value)||null);update('assignedUserIds',[]);}}><option value="">Personal task</option>{organizations.map(org=><option key={org.id} value={org.id}>{org.name}</option>)}</select>
            <label htmlFor="task-category">Category <span>*</span></label><select id="task-category" required disabled={filtersLoading} value={form.categoryId} onChange={e=>update('categoryId',e.target.value)}><option value="">Select category</option>{filters.categories.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select>
            <label htmlFor="task-priority">Priority <span>*</span></label><select id="task-priority" required disabled={filtersLoading} value={form.priorityId} onChange={e=>update('priorityId',e.target.value)}><option value="">Select priority</option>{filters.priorities.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select>
            <label htmlFor="task-status">Status <span>*</span></label><select id="task-status" required disabled={filtersLoading} value={form.statusId} onChange={e=>update('statusId',e.target.value)}><option value="">Select status</option>{filters.statuses.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select>
            <label htmlFor="task-due">Due date</label><input id="task-due" type="datetime-local" value={form.dueDate} onChange={e=>update('dueDate',e.target.value)}/>
          </section>
          <section className="tasky-editor-section"><div className="tasky-editor-section-head"><h2>Assigned to</h2><p>Choose one or more responsible members.</p></div>
            <input aria-label="Find a team member" placeholder="Search team members" value={search} onChange={e=>setSearch(e.target.value)}/>
            <div className="tasky-editor-member-list">{visibleMembers.length ? visibleMembers.map(member=><label className="tasky-editor-member" key={member.id}>
              <input type="checkbox" checked={form.assignedUserIds.includes(member.id)} onChange={()=>toggleMember(member.id)}/><span>{member.name}</span></label>) : <div className="tasky-editor-member-empty">No matching members.</div>}</div>
            <p className="tasky-editor-count">{form.assignedUserIds.length} selected</p>
          </section>
          <div className="tasky-editor-save-row"><button type="submit" disabled={saving || filtersLoading || organizationLoading} className="tasky-editor-submit"><Save size={15}/>{saving ? 'Saving…' : isEdit ? 'Save task' : 'Create task'}</button><Link to={isEdit?`/tasks/${taskId}`:'/tasks'}>Cancel</Link></div>
        </aside>
      </form>}
  </div>;
}
