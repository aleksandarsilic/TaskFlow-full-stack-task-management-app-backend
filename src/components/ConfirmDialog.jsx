import { useEffect } from 'react';
import Icon from './Icons';

export default function ConfirmDialog({ task, onClose, onConfirm }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
        <div className="confirm-icon"><Icon name="trash" size={22} /></div>
        <h2 id="confirm-title">Delete this task?</h2>
        <p><strong>{task.title}</strong> will be permanently removed. This action cannot be undone.</p>
        <div className="confirm-actions">
          <button type="button" className="secondary-button" onClick={onClose}>Cancel</button>
          <button type="button" className="danger-button" onClick={onConfirm}><Icon name="trash" size={16} /> Delete task</button>
        </div>
      </div>
    </div>
  );
}
