import { useEffect } from 'react';
import Icon from './Icons';

export default function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onDismiss, 3500);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  return (
    <div className={`toast toast-${toast.type}`} role="status">
      <Icon name={toast.type === 'error' ? 'alert' : 'check'} size={17} strokeWidth={2.2} />
      <span>{toast.message}</span>
      <button type="button" onClick={onDismiss} aria-label="Dismiss notification"><Icon name="x" size={14} /></button>
    </div>
  );
}
