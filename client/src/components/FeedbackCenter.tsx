import { useEffect, useRef, useState } from 'react';
import { Modal } from 'react-bootstrap';
import { AlertTriangle, CheckCircle, X, XCircle } from 'react-feather';
import { feedbackEvents, type ConfirmationOptions, type ToastType } from '../utils/feedback';
import '../styles/Feedback.css';
type Toast = { id: number; message: string; type: ToastType };
type Confirmation = ConfirmationOptions & { message: string; resolve: (value: boolean) => void };
export default function FeedbackCenter() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [queue, setQueue] = useState<Confirmation[]>([]);
  const sequence = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => {
    const toast = (event: Event) => {
      const detail = (event as CustomEvent<Omit<Toast, 'id'>>).detail;
      const id = ++sequence.current;
      setToasts(items => [...items.slice(-3), { ...detail, id }]);
      timers.current.push(setTimeout(() => setToasts(items => items.filter(item => item.id !== id)), detail.type === 'error' ? 8000 : 5000));
    };
    const confirm = (event: Event) => setQueue(items => [...items, (event as CustomEvent<Confirmation>).detail]);
    feedbackEvents.addEventListener('toast', toast);
    feedbackEvents.addEventListener('confirm', confirm);
    return () => { feedbackEvents.removeEventListener('toast', toast); feedbackEvents.removeEventListener('confirm', confirm); timers.current.forEach(clearTimeout); };
  }, []);
  const finish = (value: boolean) => { queue[0]?.resolve(value); setQueue(items => items.slice(1)); };
  return <>
    <div className="tasky-toaster" aria-label="Notifications">{toasts.map(toast => <div key={toast.id} className={`tasky-notification ${toast.type}`} role={toast.type === 'error' ? 'alert' : 'status'}>
      {toast.type === 'success' ? <CheckCircle size={19}/> : <XCircle size={19}/>}
      <div><strong>{toast.type === 'success' ? 'Success' : 'Something went wrong'}</strong><p>{toast.message}</p></div>
      <button aria-label="Dismiss notification" onClick={() => setToasts(items => items.filter(item => item.id !== toast.id))}><X size={16}/></button>
    </div>)}</div>
    <Modal show={queue.length > 0} onHide={() => finish(false)} centered aria-labelledby="tasky-confirm-title" className={`tasky-confirm-modal ${queue[0]?.tone === 'primary' ? 'tasky-confirm-primary' : ''}`}>
      <Modal.Body><div className="tasky-confirm-icon">{queue[0]?.tone === 'primary' ? <CheckCircle size={24}/> : <AlertTriangle size={24}/>}</div><h2 id="tasky-confirm-title">{queue[0]?.title || 'Confirm action'}</h2><p>{queue[0]?.message}</p></Modal.Body>
      <Modal.Footer><button className="tasky-confirm-cancel" onClick={() => finish(false)}>Cancel</button><button className="tasky-confirm-submit" onClick={() => finish(true)}>{queue[0]?.confirmLabel || 'Confirm'}</button></Modal.Footer>
    </Modal>
  </>;
}
