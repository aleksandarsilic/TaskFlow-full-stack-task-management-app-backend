import { useCallback, useEffect, useState } from 'react';
import { api } from './api';
import Header from './components/Header';
import AuthPage from './components/AuthPage';
import Sidebar from './components/Sidebar';
import StatsBar from './components/StatsBar';
import Toolbar from './components/Toolbar';
import TaskBoard from './components/TaskBoard';
import TaskList from './components/TaskList';
import FocusPanel from './components/FocusPanel';
import MobileNav from './components/MobileNav';
import TaskModal from './components/TaskModal';
import ConfirmDialog from './components/ConfirmDialog';
import Toast from './components/Toast';
import Icon from './components/Icons';

const EMPTY_STATS = { total: 0, todo: 0, inProgress: 0, done: 0, overdue: 0, highPriority: 0, completionRate: 0 };
const INITIAL_FILTERS = { q: '', status: '', priority: '', category: '', sort: 'newest' };

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [search, setSearch] = useState('');
  const [view, setView] = useState(() => localStorage.getItem('taskflow-view') || 'board');
  const [theme, setTheme] = useState(() => localStorage.getItem('taskflow-theme') || 'light');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('taskflow-theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('taskflow-view', view);
  }, [view]);

  useEffect(() => {
    api.me()
      .then(({ user: current }) => setUser(current))
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => (prev.q === search ? prev : { ...prev, q: search }));
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [list, summary, meta] = await Promise.all([
        api.listTasks(filters), api.getStats(), api.getCategories(),
      ]);
      setTasks(list.tasks);
      setStats(summary);
      setCategories(meta.categories);
    } catch (err) {
      if (err.status === 401) setUser(null);
      else setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    if (user) load();
  }, [load, user]);

  const notify = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);
  const dismissToast = useCallback(() => setToast(null), []);

  const setFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const saveTask = async (data) => {
    const isNew = editing === 'new';
    try {
      if (isNew) await api.createTask(data);
      else await api.updateTask(editing.id, data);
      setEditing(null);
      notify(isNew ? 'Task created successfully.' : 'Task updated successfully.');
      await load({ silent: true });
    } catch (err) {
      if (err.status === 401) setUser(null);
      else throw err;
    }
  };

  const changeStatus = async (task, status) => {
    if (task.status === status) return;
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, status } : t)));
    try {
      await api.patchTask(task.id, { status });
      await load({ silent: true });
      notify(`Moved to ${status === 'in_progress' ? 'In progress' : status === 'done' ? 'Done' : 'To do'}.`);
    } catch (err) {
      if (err.status === 401) setUser(null);
      else {
        notify(err.message, 'error');
        await load({ silent: true });
      }
    }
  };

  const confirmDelete = async () => {
    const task = deleting;
    setDeleting(null);
    try {
      await api.deleteTask(task.id);
      notify('Task deleted.');
      await load({ silent: true });
    } catch (err) {
      if (err.status === 401) setUser(null);
      else notify(err.message, 'error');
    }
  };

  const clearFilters = () => {
    setSearch('');
    setFilters(INITIAL_FILTERS);
  };

  const handleAuth = async ({ mode, name, email, password }) => {
    const result = mode === 'signup'
      ? await api.signUp({ name, email, password })
      : await api.signIn({ email, password });
    setUser(result.user);
    notify(mode === 'signup' ? `Welcome, ${result.user.name.split(' ')[0]}!` : 'Welcome back!');
  };

  const handleSignOut = async () => {
    try { await api.signOut(); } catch { /* ignore network errors on sign out */ }
    setUser(null);
    setSidebarOpen(false);
    setEditing(null);
  };

  const hasFilters = Boolean(search || filters.status || filters.priority || filters.category);
  const focusSearch = () => document.querySelector('.topbar-search input')?.focus();

  useEffect(() => {
    const onKey = (e) => {
      const target = e.target;
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;
      if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.toLowerCase() === 'n' && !editing && !deleting) {
        e.preventDefault();
        setEditing('new');
      }
      if (e.key === '/' && !editing && !deleting) {
        e.preventDefault();
        focusSearch();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [editing, deleting]);

  if (!authChecked) {
    return (
      <div className="auth-loading">
        <div className="brand-mark"><Icon name="check" size={22} strokeWidth={2.8} /></div>
        <span>Preparing your workspace...</span>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onSubmit={handleAuth} />;
  }

  return (
    <div className="app-shell">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        view={view}
        filters={filters}
        onView={setView}
        onFilter={setFilter}
        onNew={() => setEditing('new')}
        stats={stats}
      />

      <div className="workspace">
        <Header
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onMenu={() => setSidebarOpen(true)}
          onNew={() => setEditing('new')}
          search={search}
          onSearch={setSearch}
          user={user}
          onSignOut={handleSignOut}
        />

        <main className="main-content">
          <StatsBar stats={stats} />

          <div className="dashboard-row">
            <section className="tasks-panel">
              <Toolbar
                filters={filters}
                onFilter={setFilter}
                view={view}
                onView={setView}
                categories={categories}
                count={tasks.length}
              />

              {error && (
                <div className="error-banner" role="alert">
                  <Icon name="alert" size={18} />
                  <span>{error}</span>
                  <button type="button" onClick={() => load()}><Icon name="refresh" size={15} /> Retry</button>
                </div>
              )}

              {loading ? (
                <div className="loading-state"><span className="spinner" /><p>Loading your tasks...</p></div>
              ) : tasks.length ? (
                view === 'board'
                  ? <TaskBoard tasks={tasks} onEdit={setEditing} onDelete={setDeleting} onStatusChange={changeStatus} />
                  : <TaskList tasks={tasks} onEdit={setEditing} onDelete={setDeleting} onStatusChange={changeStatus} />
              ) : (
                <div className="empty-state">
                  <div className="empty-icon"><Icon name={hasFilters ? 'search' : 'inbox'} size={32} /></div>
                  <h2>{hasFilters ? 'No tasks match your filters' : 'Your workspace is clear'}</h2>
                  <p>{hasFilters ? 'Try a different search or reset the filters.' : 'Create your first task to get started.'}</p>
                  <button type="button" className="primary-button" onClick={hasFilters ? clearFilters : () => setEditing('new')}>
                    <Icon name={hasFilters ? 'refresh' : 'plus'} size={17} />
                    {hasFilters ? 'Clear filters' : 'Create a task'}
                  </button>
                </div>
              )}
            </section>

            <FocusPanel tasks={tasks} onEdit={setEditing} onNew={() => setEditing('new')} />
          </div>

          <footer className="app-footer">
            <span>TaskFlow · Your work, at a glance</span>
            <span>Press <kbd>N</kbd> for a new task · <kbd>/</kbd> to search</span>
          </footer>
        </main>
      </div>

      <MobileNav
        view={view}
        onView={setView}
        onNew={() => setEditing('new')}
        onTop={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onSearchFocus={focusSearch}
      />

      {editing && (
        <TaskModal
          task={editing}
          categories={categories}
          onClose={() => setEditing(null)}
          onSubmit={saveTask}
        />
      )}

      {deleting && (
        <ConfirmDialog
          task={deleting}
          onClose={() => setDeleting(null)}
          onConfirm={confirmDelete}
        />
      )}

      <Toast toast={toast} onDismiss={dismissToast} />
    </div>
  );
}
