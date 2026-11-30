import Icon from './Icons';

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
};

export default function Header({ theme, onToggleTheme, onMenu, onNew, search, onSearch, user, onSignOut }) {
  const today = new Date().toLocaleDateString(undefined, {
    weekday: 'long', month: 'long', day: 'numeric',
  });

  return (
    <header className="topbar">
      <button type="button" className="icon-button menu-button" onClick={onMenu} aria-label="Open navigation">
        <Icon name="list" size={19} />
      </button>

      <div className="topbar-greeting">
        <h1>{greeting()}{user ? `, ${user.name.split(' ')[0]}` : ''}</h1>
        <p>{today} · Here's your day at a glance.</p>
      </div>

      <div className="topbar-actions">
        <label className="topbar-search">
          <Icon name="search" size={17} />
          <input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search tasks..."
            aria-label="Search tasks"
          />
          {search && (
            <button type="button" className="clear-search" onClick={() => onSearch('')} aria-label="Clear search">
              <Icon name="x" size={13} />
            </button>
          )}
        </label>
        <button type="button" className="primary-button topbar-create" onClick={onNew}>
          <Icon name="plus" size={17} strokeWidth={2.5} /> New task
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
        </button>
        <div className="avatar" title={user?.email || 'Your workspace'}>{(user?.name || 'TF').slice(0, 2).toUpperCase()}</div>
        {user && (
          <button type="button" className="icon-button signout-button" onClick={onSignOut} aria-label="Sign out" title="Sign out">
            <Icon name="logout" size={18} />
          </button>
        )}
      </div>
    </header>
  );
}
