import Icon from './Icons';

export default function MobileNav({ view, onView, onNew, onTop, onSearchFocus }) {
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      <button type="button" onClick={onTop}>
        <Icon name="target" size={19} /> <span>Overview</span>
      </button>
      <button type="button" className={view === 'board' ? 'active' : ''} onClick={() => onView('board')}>
        <Icon name="board" size={19} /> <span>Board</span>
      </button>
      <button type="button" className="mobile-add" onClick={onNew} aria-label="New task">
        <Icon name="plus" size={22} strokeWidth={2.5} />
      </button>
      <button type="button" className={view === 'list' ? 'active' : ''} onClick={() => onView('list')}>
        <Icon name="list" size={19} /> <span>List</span>
      </button>
      <button type="button" onClick={onSearchFocus}>
        <Icon name="search" size={19} /> <span>Search</span>
      </button>
    </nav>
  );
}
