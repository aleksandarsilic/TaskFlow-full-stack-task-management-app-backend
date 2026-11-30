import Icon from './Icons';
import { dueDateInfo, STATUSES } from '../utils';

export default function TaskList({ tasks, onEdit, onDelete, onStatusChange }) {
  if (!tasks.length) return null;

  return (
    <div className="table-wrap">
      <table className="task-table">
        <thead>
          <tr>
            <th>Task</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Category</th>
            <th>Due date</th>
            <th className="actions-col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {tasks.map((task) => {
            const due = dueDateInfo(task.dueDate, task.status);
            return (
              <tr key={task.id} className={task.status === 'done' ? 'row-done' : ''}>
                <td data-label="Task">
                  <div className="table-task">
                    <button
                      type="button"
                      className={`check-button ${task.status === 'done' ? 'checked' : ''}`}
                      onClick={() => onStatusChange(task, task.status === 'done' ? 'todo' : 'done')}
                      aria-label={task.status === 'done' ? `Mark ${task.title} as to do` : `Mark ${task.title} as done`}
                      title={task.status === 'done' ? 'Mark as to do' : 'Mark as done'}
                    >
                      {task.status === 'done' && <Icon name="check" size={12} strokeWidth={3} />}
                    </button>
                    <div className="table-task-text">
                      <strong>{task.title}</strong>
                      {task.description && <span>{task.description}</span>}
                    </div>
                  </div>
                </td>
                <td data-label="Status">
                  <select
                    className={`status-select status-${task.status}`}
                    value={task.status}
                    onChange={(e) => onStatusChange(task, e.target.value)}
                    aria-label={`Status for ${task.title}`}
                  >
                    {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </td>
                <td data-label="Priority"><span className={`priority-badge priority-${task.priority}`}><Icon name="flag" size={12} /> {task.priority}</span></td>
                <td data-label="Category"><span className="category-chip"><Icon name="tag" size={12} /> {task.category}</span></td>
                <td data-label="Due date"><span className={`due-chip due-${due.tone}`}><Icon name="calendar" size={12} /> {due.text}</span></td>
                <td className="actions-col">
                  <div className="row-actions">
                    <button type="button" className="mini-button" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`}><Icon name="edit" size={15} /></button>
                    <button type="button" className="mini-button danger" onClick={() => onDelete(task)} aria-label={`Delete ${task.title}`}><Icon name="trash" size={15} /></button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
