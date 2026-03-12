export default function UsersView({ users, loading, error }) {
  return (
    <section className="stack">
      <header className="panel header-panel">
        <div>
          <p className="eyebrow">Users</p>
          <h1>Workspace accounts</h1>
        </div>
        <p className="header-note">
          This view is admin-only and is used to support assignment workflows.
        </p>
      </header>

      <section className="panel">
        <div className="panel-heading">
          <h2>User directory</h2>
          <span>{users.length} users</span>
        </div>

        {loading ? <p>Loading users...</p> : null}
        {error ? <p className="form-error">{error}</p> : null}

        <div className="item-list">
          {users.map((user) => (
            <article className="list-card" key={user.id}>
              <div className="list-card-header">
                <div>
                  <h3>{user.email}</h3>
                  <p>User #{user.id}</p>
                </div>
                <span className={`status-pill ${user.role === "admin" ? "resolved" : "open"}`}>
                  {user.role}
                </span>
              </div>
              <div className="list-meta">
                <span>Created: {new Date(user.created_at).toLocaleString()}</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </section>
  );
}
