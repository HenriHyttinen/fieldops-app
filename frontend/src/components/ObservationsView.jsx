import { useState } from "react";

const defaultFilters = {
  status: "",
  category: "",
  priority: ""
};

const defaultForm = {
  title: "",
  description: "",
  category: "safety",
  priority: "medium",
  location: ""
};

export default function ObservationsView({
  data,
  loading,
  error,
  onRefresh,
  onCreate,
  onUpdateStatus
}) {
  const [filters, setFilters] = useState(defaultFilters);
  const [form, setForm] = useState(defaultForm);
  const [createError, setCreateError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(event) {
    event.preventDefault();
    setCreateError("");
    setSubmitting(true);
    try {
      await onCreate(form);
      setForm(defaultForm);
    } catch (createIssue) {
      setCreateError(createIssue.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="stack">
      <header className="panel header-panel">
        <div>
          <p className="eyebrow">Observations</p>
          <h1>Incoming field reports</h1>
        </div>
        <div className="toolbar">
          <select
            value={filters.status}
            onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}
          >
            <option value="">All statuses</option>
            <option value="open">open</option>
            <option value="in_progress">in_progress</option>
            <option value="resolved">resolved</option>
            <option value="closed">closed</option>
          </select>
          <select
            value={filters.category}
            onChange={(event) =>
              setFilters((current) => ({ ...current, category: event.target.value }))
            }
          >
            <option value="">All categories</option>
            <option value="safety">safety</option>
            <option value="quality">quality</option>
            <option value="maintenance">maintenance</option>
            <option value="incident">incident</option>
          </select>
          <select
            value={filters.priority}
            onChange={(event) =>
              setFilters((current) => ({ ...current, priority: event.target.value }))
            }
          >
            <option value="">All priorities</option>
            <option value="low">low</option>
            <option value="medium">medium</option>
            <option value="high">high</option>
            <option value="critical">critical</option>
          </select>
          <button className="secondary-button" onClick={() => onRefresh(filters)} type="button">
            Apply filters
          </button>
        </div>
      </header>

      <div className="content-grid">
        <section className="panel">
          <div className="panel-heading">
            <h2>Observation list</h2>
            <span>{data?.total ?? 0} items</span>
          </div>

          {loading ? <p>Loading observations...</p> : null}
          {error ? <p className="form-error">{error}</p> : null}

          <div className="item-list">
            {data?.items?.map((item) => (
              <article className="list-card" key={item.id}>
                <div className="list-card-header">
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.location}</p>
                  </div>
                  <span className={`status-pill ${item.status}`}>{item.status}</span>
                </div>
                <p className="list-copy">{item.description}</p>
                <div className="list-meta">
                  <span>{item.category}</span>
                  <span>{item.priority}</span>
                  <span>#{item.id}</span>
                </div>
                <div className="inline-actions">
                  <select
                    defaultValue={item.status}
                    onChange={(event) => onUpdateStatus(item.id, { status: event.target.value })}
                  >
                    <option value="open">open</option>
                    <option value="in_progress">in_progress</option>
                    <option value="resolved">resolved</option>
                    <option value="closed">closed</option>
                  </select>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="panel">
          <div className="panel-heading">
            <h2>Create observation</h2>
            <span>New report</span>
          </div>

          <form className="stacked-form" onSubmit={handleCreate}>
            <label>
              Title
              <input
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                required
              />
            </label>
            <label>
              Description
              <textarea
                rows="5"
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
                required
              />
            </label>
            <label>
              Category
              <select
                value={form.category}
                onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}
              >
                <option value="safety">safety</option>
                <option value="quality">quality</option>
                <option value="maintenance">maintenance</option>
                <option value="incident">incident</option>
              </select>
            </label>
            <label>
              Priority
              <select
                value={form.priority}
                onChange={(event) => setForm((current) => ({ ...current, priority: event.target.value }))}
              >
                <option value="low">low</option>
                <option value="medium">medium</option>
                <option value="high">high</option>
                <option value="critical">critical</option>
              </select>
            </label>
            <label>
              Location
              <input
                value={form.location}
                onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))}
                required
              />
            </label>

            {createError ? <p className="form-error">{createError}</p> : null}

            <button className="primary-button" disabled={submitting} type="submit">
              {submitting ? "Saving..." : "Create observation"}
            </button>
          </form>
        </section>
      </div>
    </section>
  );
}
