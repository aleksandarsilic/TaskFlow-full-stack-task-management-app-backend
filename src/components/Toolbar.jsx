import Icon from './Icons';
import { STATUSES, PRIORITIES } from '../utils';

function Select({ value, onChange, label, children }) {
  return (
    <label className="select-wrap">
      <span className="sr-only">{label}</span>
      <select value={value} onChange={onChange} aria-label={label}>
        {children}
      </select>
      <Icon name="chevronDown" size={15} className="select-chevron" />
    </label>
  );
}

export default function Toolbar({ filters, onFilter, view, onView, categories, count }) {
  return (
    <div className="tasks-toolbar">
      <div className="tasks-heading">
        <div>
          <h2>Your tasks</h2>
          <p>{count} task{count === 1 ? '' : 's'} in view</p>
        </div>
        <div className="view-switch" role="group" aria-label="View mode">
          <button type="button" className={view === 'board' ? 'active' : ''} onClick={() => onView('board')} aria-label="Board view" title="Board view">
            <Icon name="board" size={17} />
          </button>
          <button type="button" className={view === 'list' ? 'active' : ''} onClick={() => onView('list')} aria-label="List view" title="List view">
            <Icon name="list" size={17} />
          </button>
        </div>
      </div>

      <div className="filters">
        <Select label="Filter by status" value={filters.status} onChange={(e) => onFilter('status', e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
        <Select label="Filter by priority" value={filters.priority} onChange={(e) => onFilter('priority', e.target.value)}>
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </Select>
        <Select label="Filter by category" value={filters.category} onChange={(e) => onFilter('category', e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
        <Select label="Sort tasks" value={filters.sort} onChange={(e) => onFilter('sort', e.target.value)}>
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="due">Due date</option>
          <option value="priority">Priority</option>
          <option value="title">Title A–Z</option>
        </Select>
      </div>
    </div>
  );
}
