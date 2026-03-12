import { useState } from "react";

const defaultRegister = {
  email: "",
  password: "",
  role: "user"
};

const defaultLogin = {
  email: "",
  password: ""
};

export default function LoginPanel({ onLogin, onRegister, loading, error }) {
  const [mode, setMode] = useState("login");
  const [loginForm, setLoginForm] = useState(defaultLogin);
  const [registerForm, setRegisterForm] = useState(defaultRegister);

  async function handleSubmit(event) {
    event.preventDefault();
    if (mode === "login") {
      await onLogin(loginForm);
      return;
    }
    await onRegister(registerForm);
    setMode("login");
    setLoginForm({
      email: registerForm.email,
      password: ""
    });
  }

  const activeForm = mode === "login" ? loginForm : registerForm;
  const setActiveForm = mode === "login" ? setLoginForm : setRegisterForm;

  return (
    <section className="login-shell">
      <div className="login-copy">
        <p className="eyebrow">FieldOps workspace</p>
        <h1>Operational reporting with a cleaner workflow.</h1>
        <p className="lede">
          Report what happened, turn it into a task, and keep status visible
          without losing the operational context.
        </p>
        <ul className="login-points">
          <li>Observation intake with category and priority</li>
          <li>Task ownership and due-date tracking</li>
          <li>Role-based views for admins and field users</li>
        </ul>
      </div>

      <div className="auth-card">
        <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
          <button
            className={mode === "login" ? "active" : ""}
            onClick={() => setMode("login")}
            type="button"
          >
            Login
          </button>
          <button
            className={mode === "register" ? "active" : ""}
            onClick={() => setMode("register")}
            type="button"
          >
            Register
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              type="email"
              value={activeForm.email}
              onChange={(event) =>
                setActiveForm((current) => ({
                  ...current,
                  email: event.target.value
                }))
              }
              placeholder="name@company.com"
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={activeForm.password}
              onChange={(event) =>
                setActiveForm((current) => ({
                  ...current,
                  password: event.target.value
                }))
              }
              placeholder="Minimum 8 characters"
              required
            />
          </label>

          {mode === "register" ? (
            <label>
              Role
              <select
                value={registerForm.role}
                onChange={(event) =>
                  setRegisterForm((current) => ({
                    ...current,
                    role: event.target.value
                  }))
                }
              >
                <option value="user">user</option>
                <option value="admin">admin</option>
              </select>
            </label>
          ) : null}

          {error ? <p className="form-error">{error}</p> : null}

          <button className="primary-button" disabled={loading} type="submit">
            {loading ? "Working..." : mode === "login" ? "Enter workspace" : "Create account"}
          </button>
        </form>
      </div>
    </section>
  );
}
