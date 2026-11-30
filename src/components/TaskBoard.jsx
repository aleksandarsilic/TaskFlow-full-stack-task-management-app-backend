import { useState } from 'react';
import TaskCard from './TaskCard';
import Icon from './Icons';
import { STATUSES } from '../utils';

export default function TaskBoard({ tasks, onEdit, onDelete, onStatusChange }) {
  const [draggedId, setDraggedId] = useState(null);
  const [overStatus, setOverStatus] = useState(null);

  const handleDrop = (event, status) => {
    event.preventDefault();
    setOverStatus(null);
    setDraggedId(null);
    const id = Number(event.dataTransfer.getData('text/plain'));
    const task = tasks.find((t) => t.id === id);
    if (task && task.status !== status) onStatusChange(task, status);
  };

  return (
    <div className="board">
      {STATUSES.map((status) => {
        const columnTasks = tasks.filter((t) => t.status === status.value);
        return (
          <section
            key={status.value}
            className={`board-column ${overStatus === status.value ? 'drop-active' : ''}`}
            onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setOverStatus(status.value); }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setOverStatus(null);
            }}
            onDrop={(e) => handleDrop(e, status.value)}
            aria-label={`${status.label} column`}
          >
            <div className="column-header">
              <span className="status-dot" style={{ background: status.dot }} />
              <h2>{status.label}</h2>
              <span className="column-count">{columnTasks.length}</span>
            </div>

            <div className="column-body">
              {columnTasks.length > 0 ? columnTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onDragStart={setDraggedId}
                  onDragEnd={() => { setDraggedId(null); setOverStatus(null); }}
                  dragging={draggedId === task.id}
                />
              )) : (
                <div className="column-empty">
                  <Icon name="inbox" size={26} />
                  <p>Drop a task here</p>
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
