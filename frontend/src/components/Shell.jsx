const navItems = [
  { key: "dashboard", label: "Dashboard" },
  { key: "observations", label: "Observations" },
  { key: "tasks", label: "Tasks" },
  { key: "users", label: "Users", adminOnly: true }
];

export default function Shell({
  user,
  activeView,
  onChangeView,
  onLogout,
  children
}) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div>
          <p className="eyebrow">FieldOps</p>
          <h2>Operations board</h2>
          <p className="sidebar-copy">
            A compact incident and observation workspace for internal reporting.
          </p>
        </div>

        <nav className="sidebar-nav">
          {navItems
            .filter((item) => !item.adminOnly || user.role === "admin")
            .map((item) => (
            <button
              key={item.key}
              className={activeView === item.key ? "active" : ""}
              onClick={() => onChangeView(item.key)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-user">
          <p>{user.email}</p>
          <span>{user.role}</span>
          <button onClick={onLogout} type="button">
            Sign out
          </button>
        </div>
      </aside>

      <main className="main-panel">{children}</main>
    </div>
  );
}
