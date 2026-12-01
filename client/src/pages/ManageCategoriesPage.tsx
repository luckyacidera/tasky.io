import { confirmAction, notify } from '../utils/feedback';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Plus, Edit2, Trash2 } from 'react-feather';
import axios from 'axios';
import { getCategories, createCategory, updateCategory, deleteCategory, reassignAndDeleteCategory } from '../services/categoryService';
import '../styles/Dashboard.css';
import '../styles/Categories.css';

type Category = { id: number; name: string };
function errorMessage(error: unknown) {
  if (axios.isAxiosError<{message?:string;error?:string}>(error))
    return error.response?.data?.message || error.response?.data?.error || 'Unable to complete this operation.';
  return 'Unable to complete this operation.';
}
export default function ManageCategoriesPage() {
  const [items, setItems] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [editId, setEditId] = useState<number|null>(null);
  const [reassignId, setReassignId] = useState<number|null>(null);
  const [destinationId, setDestinationId] = useState('');
  const [error, setError] = useState('');
  const setSuccess = (message: string) => { if (message) notify(message); };
  const [busy, setBusy] = useState(false);
  const refresh = useCallback(async () => {
    try {const response=await getCategories();setItems(response.data as Category[]);setError('');}
    catch {setError('Unable to load categories.');}
    finally {setLoading(false);}
  },[]);
  useEffect(()=>{void refresh();},[refresh]);
  async function submit(event:FormEvent) {
    event.preventDefault();if(!name.trim())return;
    setBusy(true);setError('');setSuccess('');
    try {
      if(editId===null){await createCategory({name:name.trim()});setSuccess('Category created.');}
      else {await updateCategory(editId,{name:name.trim()});setSuccess('Category renamed.');}
      setEditId(null);setName('');await refresh();
    }catch(error){setError(errorMessage(error));notify(errorMessage(error), 'error');}
    finally{setBusy(false);}
  }
  async function remove(id:number) {
    if(!await confirmAction('Delete this category?'))return;
    setBusy(true);setError('');setSuccess('');
    try {await deleteCategory(id);setSuccess('Category deleted.');await refresh();}
    catch {setReassignId(id);setError('This category may contain tasks. Select a replacement category to move them before deleting.');}
    finally{setBusy(false);}
  }
  async function reassign(event:FormEvent) {
    event.preventDefault();if(reassignId===null||!destinationId)return;
    setBusy(true);setError('');
    try{await reassignAndDeleteCategory(reassignId,Number(destinationId));setReassignId(null);setDestinationId('');setSuccess('Tasks moved and category deleted.');await refresh();}
    catch(error){setError(errorMessage(error));notify(errorMessage(error), 'error');}
    finally{setBusy(false);}
  }
  return <div className="tasky-categories-page">
    <div className="tasky-page-head"><div><div className="tasky-eyebrow">WORKSPACE / CATEGORIES</div><h1>Task categories</h1><p>Organize tasks by team, project, or type of work.</p></div><Link to="/tasks" className="tasky-editor-back"><ArrowLeft size={15}/> Back to tasks</Link></div>
    {error&&<div className="tasky-editor-alert" role="alert">{error}</div>}
    <div className="tasky-categories-grid"><section className="tasky-categories-list"><div className="tasky-categories-heading"><h2>Categories</h2><span>{items.length} total</span></div>
      {loading?<div className="tasky-list-skeleton"><div/><div/><div/></div>:items.length?items.map(category=><div className="tasky-categories-row" key={category.id}><span>{category.name}</span><div><button type="button" onClick={()=>{setEditId(category.id);setName(category.name);}} aria-label={`Edit ${category.name}`}><Edit2 size={15}/></button><button type="button" disabled={busy} onClick={()=>void remove(category.id)} aria-label={`Delete ${category.name}`}><Trash2 size={15}/></button></div></div>):<p className="tasky-categories-empty">No categories yet. Create one to organize tasks.</p>}
    </section><aside className="tasky-categories-side"><section><h2>{editId===null?'New category':'Rename category'}</h2><p>Give the category a descriptive, reusable name.</p><form onSubmit={submit}><label htmlFor="category-name">Category name</label><input id="category-name" required maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Development"/><div><button disabled={busy} type="submit"><Plus size={15}/>{editId===null?'Create category':'Save changes'}</button>{editId!==null&&<button type="button" onClick={()=>{setEditId(null);setName('');}}>Cancel</button>}</div></form></section>
      {reassignId!==null&&<section className="tasky-categories-reassign"><h2>Move tasks before deletion</h2><p>Choose where to move tasks currently assigned to {items.find(item=>item.id===reassignId)?.name}.</p><form onSubmit={reassign}><label htmlFor="replacement-category">Replacement category</label><select id="replacement-category" required value={destinationId} onChange={e=>setDestinationId(e.target.value)}><option value="">Select category</option>{items.filter(item=>item.id!==reassignId).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select><div><button type="submit" disabled={busy||!destinationId}>Move tasks and delete</button><button type="button" onClick={()=>{setReassignId(null);setDestinationId('');setError('');}}>Cancel</button></div></form></section>}
    </aside></div>
  </div>;
}
