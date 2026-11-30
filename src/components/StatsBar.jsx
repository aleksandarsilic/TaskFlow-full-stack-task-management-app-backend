import Icon from './Icons';

function StatCard({ icon, label, value, note, tone, bars }) {
  return (
    <article className={`metric-card metric-${tone}`}>
      <div className="metric-top">
        <span className="metric-icon"><Icon name={icon} size={18} /></span>
        <span className="metric-label">{label}</span>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-bottom">
        <span className="metric-note">{note}</span>
        <div className="mini-bars" aria-hidden="true">
          {bars.map((height, i) => <i key={i} style={{ height: `${height}%` }} />)}
        </div>
      </div>
    </article>
  );
}

export default function StatsBar({ stats }) {
  return (
    <section className="metrics-grid" aria-label="Task overview">
      <StatCard
        icon="inbox" label="Total tasks" value={stats.total}
        note={`${stats.todo + stats.inProgress} still open`} tone="lime"
        bars={[35, 52, 44, 68, 55, 78, 62]}
      />
      <StatCard
        icon="clock" label="In progress" value={stats.inProgress}
        note={`${stats.todo} queued up next`} tone="blue"
        bars={[22, 38, 30, 52, 42, 60, 48]}
      />
      <StatCard
        icon="check" label="Completed" value={stats.done}
        note={`${stats.completionRate}% of everything`} tone="green"
        bars={[18, 30, 42, 38, 58, 72, 88]}
      />
      <StatCard
        icon="alert" label="Overdue" value={stats.overdue}
        note={stats.overdue ? 'needs your attention' : 'all caught up'} tone="coral"
        bars={[60, 48, 55, 34, 42, 26, 20]}
      />
    </section>
  );
}
