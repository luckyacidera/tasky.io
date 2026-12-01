import { confirmAction, notify } from '../utils/feedback';
import { useEffect, useRef, useState, type FormEvent, type ChangeEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit2, Paperclip, Trash2, Send, Check, Download, Calendar, Clock, X } from 'react-feather';
import api from '../api/api';
import { TaskService } from '../services/taskServices';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import type { Task, ChecklistItem, Attachment } from '../interfaces/task';
import '../styles/Dashboard.css';
import '../styles/TaskDetails.css';

function formatDate(iso?: string) {
  if (!iso) return 'Not set';
  const date = new Date(iso);
  return Number.isNaN(date.valueOf()) ? 'Not set' : new Intl.DateTimeFormat('en-PH', { month:'short', day:'numeric', year:'numeric', hour:'numeric',minute:'2-digit',timeZone:'Asia/Manila' }).format(date);
}

export default function TaskDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const taskId = Number(id);
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [comment, setComment] = useState('');
  const [discussionFiles, setDiscussionFiles] = useState<{file:File; uploaded?:Attachment}[]>([]);
  const discussion = useRef<HTMLDivElement>(null);
  useEffect(()=>{if(discussion.current)discussion.current.scrollTop=discussion.current.scrollHeight;},[task?.comments.length]);
  const [checklistText, setChecklistText] = useState('');
  const [editingComment, setEditingComment] = useState<number|null>(null);
  const [editContent, setEditContent] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!Number.isInteger(taskId) || taskId <= 0) { setError('Invalid task ID.');setLoading(false);return; }
    let alive = true;
    TaskService.getTaskById(taskId).then(data=> {if(alive) setTask(data);})
      .catch(()=>{if(alive) setError('Unable to load this task. It may be unavailable or restricted.');})
      .finally(()=>{if(alive)setLoading(false);});
    return ()=>{alive=false;};
  },[taskId]);
  async function refresh() { setTask(await TaskService.getTaskById(taskId)); }
  async function perform(action: ()=>Promise<unknown>, feedback: string) {
    setBusy(true);setError('');
    try { await action(); await refresh(); notify('Task updated.'); return true; }
    catch {setError(feedback);notify(feedback, 'error');return false;}
    finally {setBusy(false);}
  }
  async function changeStatus(statusName:string) {
    await perform(()=>api.patch(`/TaskItem/${taskId}/status`,{statusName}), 'Unable to change task status.');
  }
  async function toggleChecklist(item: ChecklistItem) {
    const next = !item.isCompleted;
    if (!await confirmAction(next ? `Mark “${item.description}” as complete? Your name will be recorded as the person who checked it.` : `Reopen “${item.description}”? The current completion will be cleared.`, { title: next ? 'Complete checklist item?' : 'Reopen checklist item?', confirmLabel: next ? 'Mark complete' : 'Reopen item', tone: 'primary' })) return;
    setBusy(true);setError('');
    try {
      await api.patch(`/Checklist/${item.id}/completion`, { isCompleted: next, version: item.version });
      await refresh();
      notify(next ? 'Checklist item completed.' : 'Checklist item reopened.');
    } catch (error) {
      const message = axios.isAxiosError(error) ? error.response?.data?.message || 'Unable to update the checklist item.' : 'Unable to update the checklist item.';
      notify(message, 'error');
      await refresh().catch(()=>setError('Unable to refresh the task. Reload the page.'));
    } finally { setBusy(false); }
  }
  async function addChecklist(e:FormEvent) {
    e.preventDefault();if(checklistText.trim().length<3)return;
    const success = await perform(()=>api.post(`/Checklist/${taskId}`,{items:[{description:checklistText.trim()}]}),'Unable to add a checklist item.');
    if(success)setChecklistText('');
  }
  function selectDiscussionFiles(event: ChangeEvent<HTMLInputElement>) {
    const incoming=Array.from(event.target.files || []); event.target.value='';
    if(incoming.length+discussionFiles.length>10){notify('Attach up to 10 files per comment.','error');return;}
    if(incoming.some(file=>file.size>10*1024*1024||!/\.(jpe?g|png|pdf|docx|xlsx|pptx)$/i.test(file.name))){notify('Use images, PDFs, or Office documents up to 10 MB each.','error');return;}
    setDiscussionFiles(files=>[...files,...incoming.map(file=>({file}))]);
  }
  async function removeDiscussionFile(index:number) {
    const entry=discussionFiles[index];setBusy(true);
    try{if(entry.uploaded)await TaskService.deleteAttachment(entry.uploaded.id);setDiscussionFiles(files=>files.filter((_,position)=>position!==index));}
    catch{notify('Unable to remove this upload.','error');}finally{setBusy(false);}
  }
  async function addComment(e:FormEvent) {
    e.preventDefault();if((!comment.trim()&&!discussionFiles.length)||(comment.trim()&&comment.trim().length<5))return;
    setBusy(true);
    const pending=[...discussionFiles];
    try {
      for(let index=0;index<pending.length;index++) {
        if(!pending[index].uploaded){pending[index]={...pending[index],uploaded:await TaskService.uploadAttachment(taskId,pending[index].file)};setDiscussionFiles([...pending]);}
      }
      await api.post(`/Comment/${taskId}`,{content:comment.trim()||'Shared files.',attachmentIds:pending.map(entry=>entry.uploaded!.id)});
      setComment('');setDiscussionFiles([]);await refresh();notify('Comment posted.');
    } catch(reason) {notify(axios.isAxiosError(reason)?reason.response?.data?.message||'Unable to post. Uploaded files are kept so you can retry.':'Unable to post the comment.','error');}
    finally{setBusy(false);}
  }
  async function saveComment(e:FormEvent,commentId:number) {
    e.preventDefault();if(!editContent.trim())return;
    const success=await perform(()=>api.put(`/Comment/${commentId}`,{content:editContent.trim()}),'Unable to update your comment.');
    if(success)setEditingComment(null);
  }
  async function removeTask() {
    if(!await confirmAction('Delete this task and its checklist, comments, and files?'))return;
    setBusy(true);setError('');
    try { await TaskService.deleteTask(taskId);notify('Task deleted.');navigate('/tasks',{replace:true}); }
    catch {setError('Unable to delete the task.');setBusy(false);}
  }
  if(loading)return <div className="tasky-details-skeleton" aria-label="Loading task"><div/><div/><div/></div>;
  if(!task)return <div className="tasky-details-message" role="alert">{error||'Task not found.'} <Link to="/tasks">Return to tasks</Link></div>;
  const isCreator = task.createdById === user?.id;
  const isParticipant = isCreator || task.assignedUsers.some(assigned=>assigned.userId===user?.id);
  const canManage = isCreator || role==='admin';
  const completed=task.checklistItems.filter(item=>item.isCompleted).length;
  const progress=task.checklistItems.length ? Math.round(completed/task.checklistItems.length*100) : 0;
  return <div className="tasky-details-page">
    <div className="tasky-details-breadcrumb"><Link to="/tasks"><ArrowLeft size={15}/> All tasks</Link><span>/</span><span>Task #{task.id}</span></div>
    <div className="tasky-details-header"><div><div className="tasky-eyebrow">TASK / {String(task.id).padStart(4,'0')}</div><h1>{task.title}</h1><div className="tasky-details-badges"><span>{task.category?.name||'Uncategorized'}</span><span>{task.priority?.name||'Unprioritized'} priority</span><span>{task.status?.name||'Unknown status'}</span></div></div>
      <div className="tasky-details-actions">{isCreator&&<Link to={`/tasks/${task.id}/edit`}><Edit2 size={15}/> Edit</Link>}{canManage&&<button type="button" onClick={()=>void removeTask()} disabled={busy} className="tasky-details-danger"><Trash2 size={15}/> Delete</button>}</div></div>
    {error&&<div className="tasky-editor-alert" role="alert">{error}<button type="button" onClick={()=>setError('')} aria-label="Dismiss error">×</button></div>}
    <div className="tasky-details-grid"><div className="tasky-details-main">
      <section className="tasky-details-section"><h2>Description</h2><p className="tasky-details-description">{task.description||'No description added.'}</p></section>
      <section className="tasky-details-section"><div className="tasky-details-section-head"><h2>Checklist <span>{completed}/{task.checklistItems.length}</span></h2><span className="tasky-mono">{progress}%</span></div><div role="progressbar" aria-label="Checklist completion" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} className="tasky-details-progress"><span style={{width:`${progress}%`}}/></div>
        <div className="tasky-details-checklist">{task.checklistItems.map(item=>{
          const privileged = role === 'admin' || task.organizationOwnerId === user?.id;
          const canToggle = item.isCompleted ? privileged || item.completedById === user?.id : privileged || isParticipant;
          return <label key={item.id} className={`tasky-details-checkrow ${!canToggle ? 'is-locked' : ''}`} title={!canToggle ? 'Only the person who checked this item, the team leader, or an admin can reopen it.' : undefined}>
            <input type="checkbox" aria-label={item.description} checked={item.isCompleted} disabled={busy||!canToggle} onChange={()=>void toggleChecklist(item)}/>
            <span className="tasky-check-content"><span className={item.isCompleted?'completed':''}>{item.description}</span>{item.isCompleted && <small>{item.completedByName ? `Checked by ${item.completedByName}` : 'Completed before tracking was enabled'}{item.completedAt && <> · <time dateTime={item.completedAt}>{formatDate(item.completedAt)}</time></>}{!canToggle && <span className="tasky-check-locked"> · Locked</span>}</small>}</span>{item.isCompleted&&<Check size={15}/>}
          </label>;
        })}{!task.checklistItems.length&&<p className="tasky-details-empty">No checklist items yet.</p>}</div>
        {isParticipant&&<form onSubmit={addChecklist} className="tasky-details-inline-form"><input aria-label="New checklist item" minLength={3} maxLength={500} placeholder="Add a checklist item" value={checklistText} onChange={e=>setChecklistText(e.target.value)}/><button disabled={busy||checklistText.trim().length<3}>Add step</button></form>}
      </section>
      <section className="tasky-details-section"><h2>Discussion <span>{task.comments.length}</span></h2><div className="tasky-details-discussion" ref={discussion} role="log" aria-label="Task discussion" aria-live="polite" tabIndex={0}>
        {task.comments.map(entry=><article key={entry.id} className="tasky-details-comment"><div className="tasky-details-comment-top"><strong>{entry.userName||'Member'}</strong><time>{formatDate(entry.dateCreated)}</time></div>
          {editingComment===entry.id ? <form className="tasky-details-comment-edit" onSubmit={e=>void saveComment(e,entry.id)}><textarea aria-label="Edit comment" minLength={5} maxLength={2000} value={editContent} onChange={e=>setEditContent(e.target.value)}/><div><button disabled={busy} type="submit">Save</button><button type="button" onClick={()=>setEditingComment(null)}>Cancel</button></div></form> : <p>{entry.content}</p>}
          {entry.attachments.length>0 && <div className="tasky-comment-attachments">{entry.attachments.map(file=><button key={file.id} type="button" className="tasky-comment-download" disabled={busy} aria-label={`Download ${file.fileName}${file.fileExtension}`} onClick={()=>void TaskService.downloadAttachment(file.id,file.fileName+file.fileExtension).catch(()=>notify('Download failed.','error'))}><Paperclip size={14}/><span>{file.fileName}{file.fileExtension}</span><Download size={14}/></button>)}</div>}
          {entry.userId===user?.id && editingComment!==entry.id && <div className="tasky-details-comment-actions"><button type="button" onClick={()=>{setEditingComment(entry.id);setEditContent(entry.content);}}>Edit</button><button type="button" disabled={busy} onClick={async ()=>{if(await confirmAction('Delete this comment?'))void perform(()=>api.delete(`/Comment/${entry.id}`),'Unable to delete comment.');}}>Delete</button></div>}
        </article>)}{!task.comments.length&&<p className="tasky-details-empty">No comments yet.</p>}</div>
        {(isParticipant||role==='admin')&&<form onSubmit={addComment} className="tasky-details-comment-form"><label htmlFor="task-comment">Add a comment</label><textarea id="task-comment" rows={3} value={comment} maxLength={2000} minLength={5} disabled={busy} onChange={e=>setComment(e.target.value)} placeholder="Write an update or share files with the team"/>
          {discussionFiles.length>0&&<div className="tasky-discussion-pending">{discussionFiles.map((entry,index)=><div key={index}><Paperclip size={14}/><span>{entry.file.name}</span>{entry.uploaded&&<small>Uploaded</small>}<button type="button" disabled={busy} aria-label={`Remove ${entry.file.name}`} onClick={()=>void removeDiscussionFile(index)}><X size={14}/></button></div>)}</div>}
          <div className="tasky-discussion-composer-actions"><label className="tasky-discussion-attach"><Paperclip size={15}/> Attach files<input type="file" aria-label="Attach discussion files" multiple accept=".jpg,.jpeg,.png,.pdf,.docx,.xlsx,.pptx" disabled={busy} onChange={selectDiscussionFiles}/></label><button disabled={busy||(!comment.trim()&&!discussionFiles.length)||!!(comment.trim()&&comment.trim().length<5)}><Send size={15}/> {busy?'Posting…':'Post comment'}</button></div><small className="tasky-discussion-file-hint">Up to 10 files · 10 MB each · Images, PDF, and Office documents</small>
        </form>}

      </section>
    </div><aside className="tasky-details-side">
      <section className="tasky-details-section"><h2>Details</h2><div className="tasky-details-metadata"><div><span><Calendar size={14}/> Due date</span><strong>{formatDate(task.dueDate)}</strong></div><div><span><Clock size={14}/> Created</span><strong>{formatDate(task.dateCreated)}</strong></div><div><span>Created by</span><strong>{task.createdBy?.fullName||'Unknown'}</strong></div></div>
        {isParticipant&&<><label className="tasky-details-status-label" htmlFor="task-status-control">Task status</label><select id="task-status-control" value={task.status?.name||''} disabled={busy} onChange={e=>void changeStatus(e.target.value)}>{['To Do','In Progress','On Hold','Done'].map(status=><option key={status} value={status}>{status}</option>)}</select></>}
      </section>
      <section className="tasky-details-section"><h2>Assigned members</h2>{task.assignedUsers.length?task.assignedUsers.map(member=><div key={member.userId} className="tasky-details-member"><span className="tasky-details-avatar">{member.fullName.split(' ').map(word=>word[0]).slice(0,2).join('').toUpperCase()}</span><span>{member.fullName}</span></div>):<p className="tasky-details-empty">No members assigned.</p>}</section>
      <section className="tasky-details-section"><h2>Attachments <span>{task.attachments.length}</span></h2>{task.attachments.length?task.attachments.map(item=><div className="tasky-details-file" key={item.id}><Paperclip size={15}/><span title={item.fileName+item.fileExtension}>{item.fileName}{item.fileExtension}</span><button type="button" disabled={busy} title="Download" aria-label={`Download ${item.fileName}`} onClick={()=>void TaskService.downloadAttachment(item.id,item.fileName+item.fileExtension).catch(()=>setError('Download failed.'))}><Download size={15}/></button>{item.uploadedById===user?.id&&<button type="button" disabled={busy} title="Remove attachment" aria-label={`Delete ${item.fileName}`} onClick={async ()=>{if(await confirmAction('Delete this attachment?'))void perform(()=>TaskService.deleteAttachment(item.id),'Unable to delete attachment.');}}><Trash2 size={15}/></button>}</div>):<p className="tasky-details-empty">No attachments yet.</p>}</section>
    </aside></div>
  </div>;
}
