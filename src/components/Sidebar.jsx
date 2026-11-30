import Icon from './Icons';

function NavItem({ icon, label, active, onClick, badge }) {
  return (
    <button type="button" className={`nav-item ${active ? 'active' : ''}`} onClick={onClick}>
      <Icon name={icon} size={18} />
      <span>{label}</span>
      {badge !== undefined && <span className="nav-badge">{badge}</span>}
    </button>
  );
}

export default function Sidebar({ open, onClose, view, filters, onView, onFilter, onNew, stats }) {
  const go = (action) => { action(); onClose(); };
  const day = new Date().toLocaleDateString(undefined, { day: '2-digit', month: 'short' });

  return (
    <>
      {open && <div className="sidebar-scrim" onClick={onClose} aria-hidden="true" />}
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark"><Icon name="check" size={22} strokeWidth={2.8} /></div>
          <div>
            <div className="brand-name">TaskFlow</div>
            <div className="brand-tagline">Personal workspace</div>
          </div>
          <button type="button" className="sidebar-close icon-button" onClick={onClose} aria-label="Close menu">
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="sidebar-section-label">Workspace</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <NavItem icon="target" label="Overview" active={!filters.status && !filters.priority && !filters.category} onClick={() => go(() => { onFilter('status', ''); onFilter('priority', ''); onFilter('category', ''); })} />
          <NavItem icon="board" label="Board" active={view === 'board' && !filters.status && !filters.priority} onClick={() => go(() => onView('board'))} />
          <NavItem icon="list" label="My tasks" active={view === 'list' && !filters.status && !filters.priority} onClick={() => go(() => onView('list'))} />
        </nav>

        <div className="sidebar-section-label">Focus</div>
        <nav className="sidebar-nav" aria-label="Quick filters">
          <NavItem icon="flag" label="High priority" active={filters.priority === 'high'} badge={stats.highPriority} onClick={() => go(() => onFilter('priority', filters.priority === 'high' ? '' : 'high'))} />
          <NavItem icon="clock" label="In progress" active={filters.status === 'in_progress'} badge={stats.inProgress} onClick={() => go(() => onFilter('status', filters.status === 'in_progress' ? '' : 'in_progress'))} />
          <NavItem icon="alert" label="Overdue" badge={stats.overdue} onClick={() => go(() => { onView('list'); onFilter('status', ''); })} />
        </nav>

        <div className="sidebar-spacer" />

        <button type="button" className="sidebar-create" onClick={() => go(onNew)}>
          <Icon name="plus" size={18} strokeWidth={2.5} /> New task
        </button>

        <div className="sidebar-today">
          <div className="today-ring" style={{ '--pct': `${stats.completionRate}%` }}>
            <span>{stats.completionRate}%</span>
          </div>
          <div>
            <strong>Today's progress</strong>
            <span>{day} · {stats.done} of {stats.total} done</span>
          </div>
        </div>
      </aside>
    </>
  );
}
