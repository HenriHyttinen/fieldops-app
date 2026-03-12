function MetricCard({ label, value, tone }) {
  return (
    <article className={`metric-card ${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}

export default function DashboardView({ data, loading, error }) {
  if (loading) {
    return <section className="panel">Loading dashboard...</section>;
  }

  if (error) {
    return <section className="panel error-panel">{error}</section>;
  }

  if (!data) {
    return <section className="panel">No dashboard data available.</section>;
  }

  return (
    <section className="stack">
      <header className="panel header-panel">
        <div>
          <p className="eyebrow">Overview</p>
          <h1>Current operating picture</h1>
        </div>
        <p className="header-note">
          Metrics are pulled directly from the API and scoped by user role.
        </p>
      </header>

      <div className="metric-grid">
        <MetricCard label="Open observations" value={data.open_observations} tone="sand" />
        <MetricCard
          label="Resolved observations"
          value={data.resolved_observations}
          tone="mint"
        />
        <MetricCard label="Overdue tasks" value={data.overdue_tasks} tone="coral" />
      </div>

      <section className="panel">
        <div className="panel-heading">
          <h2>Observations by category</h2>
          <span>Live aggregate</span>
        </div>
        <div className="category-bars">
          {Object.entries(data.observations_by_category).map(([category, count]) => (
            <div className="category-row" key={category}>
              <div className="category-meta">
                <span>{category}</span>
                <strong>{count}</strong>
              </div>
              <div className="bar-track">
                <div
                  className="bar-fill"
                  style={{
                    width: `${Math.max(10, count * 12)}px`
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </section>
  );
}
