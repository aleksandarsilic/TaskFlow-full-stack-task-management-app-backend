import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import { STATUSES, PRIORITIES, todayISO } from '../utils';

export default function TaskModal({ task, categories, onClose, onSubmit }) {
  const isNew = task === 'new';
  const [form, setForm] = useState(() => ({
    title: isNew ? '' : task.title,
    description: isNew ? '' : task.description,
    status: isNew ? 'todo' : task.status,
    priority: isNew ? 'medium' : task.priority,
    category: isNew ? '' : task.category,
    dueDate: isNew ? '' : task.dueDate ?? '',
  }));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const titleRef = useRef(null);

  useEffect(() => {
    titleRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape' && !saving) onClose(); };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose, saving]);

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.title.trim()) {
      setError('Please enter a task title.');
      titleRef.current?.focus();
      return;
    }
    setSaving(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        status: form.status,
        priority: form.priority,
        category: form.category.trim() || 'General',
        dueDate: form.dueDate || null,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && !saving) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <div className="modal-header">
          <div>
            <h2 id="modal-title">{isNew ? 'Create a new task' : 'Edit task'}</h2>
            <p>{isNew ? 'Add something new to your workflow.' : 'Update the details below.'}</p>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close dialog" disabled={saving}><Icon name="x" size={19} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <label className="field">
              <span>Title <em>*</em></span>
              <input ref={titleRef} type="text" value={form.title} onChange={set('title')} maxLength={200} placeholder="e.g. Review design mockups" />
            </label>

            <label className="field">
              <span>Description</span>
              <textarea value={form.description} onChange={set('description')} maxLength={2000} rows={3} placeholder="Add a little more detail..." />
            </label>

            <div className="field-row">
              <label className="field">
                <span>Status</span>
                <select value={form.status} onChange={set('status')}>
                  {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
              </label>
              <label className="field">
                <span>Priority</span>
                <select value={form.priority} onChange={set('priority')}>
                  {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </label>
            </div>

            <div className="field-row">
              <label className="field">
                <span>Category</span>
                <input type="text" value={form.category} onChange={set('category')} maxLength={50} list="category-options" placeholder="General" />
                <datalist id="category-options">
                  {categories.map((c) => <option key={c} value={c} />)}
                </datalist>
              </label>
              <label className="field">
                <span>Due date</span>
                <input type="date" value={form.dueDate} onChange={set('dueDate')} min={isNew ? todayISO() : undefined} />
              </label>
            </div>

            {error && <div className="form-error"><Icon name="alert" size={16} /> {error}</div>}
          </div>

          <div className="modal-footer">
            <button type="button" className="secondary-button" onClick={onClose} disabled={saving}>Cancel</button>
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? 'Saving...' : isNew ? <><Icon name="plus" size={17} /> Create task</> : <><Icon name="check" size={17} /> Save changes</>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
