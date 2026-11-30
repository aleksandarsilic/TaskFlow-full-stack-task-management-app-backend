export const STATUSES = [
  { value: 'todo', label: 'To do', dot: '#64748b' },
  { value: 'in_progress', label: 'In progress', dot: '#6366f1' },
  { value: 'done', label: 'Done', dot: '#10b981' },
];

export const PRIORITIES = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export const statusLabel = (value) => STATUSES.find((s) => s.value === value)?.label ?? value;
export const priorityLabel = (value) => PRIORITIES.find((p) => p.value === value)?.label ?? value;

export function formatDate(value) {
  if (!value) return 'No due date';
  const date = new Date(`${value}T00:00:00`);
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function dueDateInfo(value, status) {
  if (!value) return { tone: 'none', text: 'No due date' };
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(`${value}T00:00:00`);
  const days = Math.round((due - today) / 86400000);

  if (status === 'done') return { tone: 'done', text: formatDate(value) };
  if (days < 0) return { tone: 'overdue', text: `${Math.abs(days)}d overdue` };
  if (days === 0) return { tone: 'today', text: 'Due today' };
  if (days === 1) return { tone: 'soon', text: 'Tomorrow' };
  return { tone: 'normal', text: formatDate(value) };
}

export function initials(name) {
  return name.trim().slice(0, 2).toUpperCase() || '?';
}

export function todayISO() {
  const d = new Date();
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 10);
}
