export type ToastType = 'success' | 'error';
export const feedbackEvents = new EventTarget();
export function notify(message: string, type: ToastType = 'success') {
  feedbackEvents.dispatchEvent(new CustomEvent('toast', { detail: { message, type } }));
}
export type ConfirmationOptions = { title?: string; confirmLabel?: string; tone?: 'danger' | 'primary' };
export function confirmAction(message: string, options: ConfirmationOptions = {}): Promise<boolean> {
  return new Promise(resolve => feedbackEvents.dispatchEvent(new CustomEvent('confirm', { detail: { message, resolve, ...options } })));
}
