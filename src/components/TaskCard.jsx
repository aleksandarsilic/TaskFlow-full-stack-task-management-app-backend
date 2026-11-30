import Icon from './Icons';
import { dueDateInfo } from '../utils';

export default function TaskCard({ task, onEdit, onDelete, onDragStart, onDragEnd, dragging }) {
  const due = dueDateInfo(task.dueDate, task.status);

  return (
    <article
      className={`task-card ${dragging ? 'dragging' : ''}`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('text/plain', String(task.id));
        e.dataTransfer.effectAllowed = 'move';
        onDragStart(task.id);
      }}
      onDragEnd={onDragEnd}
      onDoubleClick={() => onEdit(task)}
    >
      <div className="task-card-top">
        <span className={`priority-badge priority-${task.priority}`}>
          <Icon name="flag" size={12} strokeWidth={2.2} /> {task.priority}
        </span>
        <span className="drag-handle" title="Drag to change status"><Icon name="grip" size={16} /></span>
      </div>

      <h3 className="task-title">{task.title}</h3>
      {task.description && <p className="task-description">{task.description}</p>}

      <div className="task-meta">
        <span className="category-chip"><Icon name="tag" size={13} /> {task.category}</span>
        <span className={`due-chip due-${due.tone}`}><Icon name={due.tone === 'overdue' ? 'alert' : 'calendar'} size={13} /> {due.text}</span>
      </div>

      <div className="task-card-footer">
        <span className="task-id">#{String(task.id).padStart(3, '0')}</span>
        <div className="card-actions">
          <button type="button" className="mini-button" onClick={() => onEdit(task)} aria-label={`Edit ${task.title}`} title="Edit task">
            <Icon name="edit" size={15} />
          </button>
          <button type="button" className="mini-button danger" onClick={() => onDelete(task)} aria-label={`Delete ${task.title}`} title="Delete task">
            <Icon name="trash" size={15} />
          </button>
        </div>
      </div>
    </article>
  );
}
