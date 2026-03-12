import { useState } from "react";

const defaultCreateForm = {
  observation_id: "",
  assigned_user: "",
  due_date: "",
  notes: ""
};

export default function TasksView({
  data,
  loading,
  error,
  isAdmin,
  users,
  usersError,
  onRefresh,
  onCreate,
  onUpdate
}) {
  const [filters, setFilters] = useState({
    status: "",
    assigned_user: "",
    overdue: ""
  });
  const [form, setForm] = useState(defaultCreateForm);
  const [createError, setCreateError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleCreate(event) {
    event.preventDefault();
    setCreateError("");
    setSubmitting(true);
    try {
      await onCreate({
        ...form,
        observation_id: Number(form.observation_id),
        assigned_user: Number(form.assigned_user),
        due_date: new Date(form.due_date).toISOString()
      });
      setForm(defaultCreateForm);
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
          <p className="eyebrow">Tasks</p>
          <h1>Assigned work and due dates</h1>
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
          {isAdmin && users.length > 0 ? (
            <select
              value={filters.assigned_user}
              onChange={(event) =>
                setFilters((current) => ({ ...current, assigned_user: event.target.value }))
              }
            >
              <option value="">Any assignee</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.email}
                </option>
              ))}
            </select>
          ) : (
            <input
              type="number"
              min="1"
              placeholder="Assigned user ID"
              value={filters.assigned_user}
              onChange={(event) =>
                setFilters((current) => ({ ...current, assigned_user: event.target.value }))
              }
            />
          )}
          <select
            value={filters.overdue}
            onChange={(event) => setFilters((current) => ({ ...current, overdue: event.target.value }))}
          >
            <option value="">Any due state</option>
            <option value="true">overdue only</option>
            <option value="false">not overdue</option>
          </select>
          <button className="secondary-button" onClick={() => onRefresh(filters)} type="button">
            Apply filters
          </button>
        </div>
      </header>

      <div className="content-grid">
        <section className="panel">
          <div className="panel-heading">
            <h2>Task list</h2>
            <span>{data?.total ?? 0} items</span>
          </div>

          {loading ? <p>Loading tasks...</p> : null}
          {error ? <p className="form-error">{error}</p> : null}

          <div className="item-list">
            {data?.items?.map((task) => (
              <article className="list-card" key={task.id}>
                <div className="list-card-header">
                  <div>
                    <h3>Task #{task.id}</h3>
                    <p>Observation #{task.observation_id}</p>
                  </div>
                  <span className={`status-pill ${task.status}`}>{task.status}</span>
                </div>

                <p className="list-copy">{task.notes || "No notes added yet."}</p>

                <div className="list-meta">
                  <span>
                    Assigned:{" "}
                    {users.find((user) => user.id === task.assigned_user)?.email || task.assigned_user}
                  </span>
                  <span>Due: {new Date(task.due_date).toLocaleString()}</span>
                </div>

                <div className="inline-actions">
                  <select
                    defaultValue={task.status}
                    onChange={(event) => onUpdate(task.id, { status: event.target.value })}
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
            <h2>Create task</h2>
            <span>{isAdmin ? "Admin only" : "Requires admin role"}</span>
          </div>

          {isAdmin ? (
            <form className="stacked-form" onSubmit={handleCreate}>
              <label>
                Observation ID
                <input
                  type="number"
                  min="1"
                  value={form.observation_id}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, observation_id: event.target.value }))
                  }
                  required
                />
              </label>

              {usersError ? <p className="form-error">{usersError}</p> : null}
              <label>
                Assignee
                <select
                  value={form.assigned_user}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, assigned_user: event.target.value }))
                  }
                  required
                >
                  <option value="">Select assignee</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.email} ({user.role})
                    </option>
                  ))}
                </select>
              </label>

              {users.length === 0 ? (
                <p className="muted-copy">
                  No assignable users found yet. Register another account first.
                </p>
              ) : null}
              <label>
                Due date
                <input
                  type="datetime-local"
                  value={form.due_date}
                  onChange={(event) => setForm((current) => ({ ...current, due_date: event.target.value }))}
                  required
                />
              </label>
              <label>
                Notes
                <textarea
                  rows="5"
                  value={form.notes}
                  onChange={(event) => setForm((current) => ({ ...current, notes: event.target.value }))}
                />
              </label>

              {createError ? <p className="form-error">{createError}</p> : null}

              <button className="primary-button" disabled={submitting} type="submit">
                {submitting ? "Saving..." : "Create task"}
              </button>
            </form>
          ) : (
            <p className="muted-copy">
              Task creation is limited to admins in the current backend flow.
            </p>
          )}
        </section>
      </div>
    </section>
  );
}
