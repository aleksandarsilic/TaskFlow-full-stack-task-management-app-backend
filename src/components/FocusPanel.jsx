import Icon from './Icons';
import { dueDateInfo, priorityLabel } from '../utils';

export default function FocusPanel({ tasks, onEdit, onNew }) {
  const open = tasks.filter((t) => t.status !== 'done');
  const ranked = [...open].sort((a, b) => {
    const rank = { high: 0, medium: 1, low: 2 };
    return rank[a.priority] - rank[b.priority];
  });
  const next = ranked[0];
  const due = next ? dueDateInfo(next.dueDate, next.status) : null;
  const counts = {
    high: open.filter((t) => t.priority === 'high').length,
    medium: open.filter((t) => t.priority === 'medium').length,
    low: open.filter((t) => t.priority === 'low').length,
  };

  return (
    <aside className="focus-panel" aria-label="Focus overview">
      <section className="focus-card">
        <div className="focus-card-head">
          <span className="focus-kicker"><Icon name="sparkles" size={15} /> Up next</span>
          <span className="focus-dot" />
        </div>
        {next ? (
          <>
            <h3>{next.title}</h3>
            <p>{next.description || 'No description added yet.'}</p>
            <div className="focus-tags">
              <span className={`priority-badge priority-${next.priority}`}><Icon name="flag" size={12} /> {priorityLabel(next.priority)}</span>
              <span className={`due-chip due-${due.tone}`}><Icon name="calendar" size={12} /> {due.text}</span>
            </div>
            <button type="button" className="focus-cta" onClick={() => onEdit(next)}>
              Open task <Icon name="arrowRight" size={16} />
            </button>
          </>
        ) : (
          <>
            <h3>All caught up</h3>
            <p>No open tasks. Enjoy the calm, or add something new.</p>
            <button type="button" className="focus-cta" onClick={onNew}>
              Add a task <Icon name="arrowRight" size={16} />
            </button>
          </>
        )}
      </section>

      <section className="mix-card">
        <div className="mix-head">
          <h3>Priority mix</h3>
          <span>{open.length} open</span>
        </div>
        {Object.entries(counts).map(([key, value]) => (
          <div className="mix-row" key={key}>
            <span className={`mix-label mix-${key}`}>{key}</span>
            <div className="mix-track"><i className={`mix-fill mix-${key}`} style={{ width: `${open.length ? (value / open.length) * 100 : 0}%` }} /></div>
            <strong>{value}</strong>
          </div>
        ))}
      </section>

      <section className="tip-card">
        <Icon name="clock" size={20} />
        <div>
          <strong>Stay in the flow</strong>
          <p>Press <kbd>N</kbd> to add a task without leaving your board.</p>
        </div>
      </section>
    </aside>
  );
}
