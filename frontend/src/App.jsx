import { useEffect, useState } from "react";
import DashboardView from "./components/DashboardView";
import LoginPanel from "./components/LoginPanel";
import ObservationsView from "./components/ObservationsView";
import Shell from "./components/Shell";
import TasksView from "./components/TasksView";
import UsersView from "./components/UsersView";
import {
  createObservationAttachment,
  createObservationComment,
  createObservation,
  createTask,
  getDashboard,
  getObservationAttachments,
  getObservationComments,
  getObservationActivity,
  getObservation,
  getObservations,
  getTasks,
  getUsers,
  login,
  registerUser,
  updateObservation,
  updateTask
} from "./lib/api";

const sessionKey = "fieldops-session";

export default function App() {
  const [session, setSession] = useState(() => {
    const raw = window.localStorage.getItem(sessionKey);
    return raw ? JSON.parse(raw) : null;
  });
  const [activeView, setActiveView] = useState("dashboard");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [dashboardState, setDashboardState] = useState({
    data: null,
    loading: false,
    error: ""
  });
  const [observationsState, setObservationsState] = useState({
    data: null,
    loading: false,
    error: ""
  });
  const [tasksState, setTasksState] = useState({
    data: null,
    loading: false,
    error: ""
  });
  const [usersState, setUsersState] = useState({
    data: [],
    loading: false,
    error: ""
  });

  useEffect(() => {
    if (!session) {
      window.localStorage.removeItem(sessionKey);
      return;
    }
    window.localStorage.setItem(sessionKey, JSON.stringify(session));
  }, [session]);

  useEffect(() => {
    if (!session) {
      return;
    }
    void refreshDashboard();
    void refreshObservations();
    void refreshTasks();
    void refreshUsers();
  }, [session]);

  async function handleLogin(credentials) {
    setAuthError("");
    setAuthLoading(true);
    try {
      const tokenData = await login(credentials);
      setSession({
        token: tokenData.access_token,
        user: tokenData.user
      });
      setActiveView("dashboard");
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleRegister(payload) {
    setAuthError("");
    setAuthLoading(true);
    try {
      await registerUser(payload);
    } catch (error) {
      setAuthError(error.message);
      throw error;
    } finally {
      setAuthLoading(false);
    }
  }

  function handleLogout() {
    setSession(null);
    setDashboardState({ data: null, loading: false, error: "" });
    setObservationsState({ data: null, loading: false, error: "" });
    setTasksState({ data: null, loading: false, error: "" });
    setUsersState({ data: [], loading: false, error: "" });
    setAuthError("");
  }

  async function refreshDashboard() {
    if (!session) {
      return;
    }
    setDashboardState((current) => ({ ...current, loading: true, error: "" }));
    try {
      const data = await getDashboard(session.token);
      setDashboardState({ data, loading: false, error: "" });
    } catch (error) {
      setDashboardState({ data: null, loading: false, error: error.message });
    }
  }

  async function refreshObservations(filters = {}) {
    if (!session) {
      return;
    }
    setObservationsState((current) => ({ ...current, loading: true, error: "" }));
    try {
      const data = await getObservations(session.token, filters);
      setObservationsState({ data, loading: false, error: "" });
    } catch (error) {
      setObservationsState({ data: null, loading: false, error: error.message });
    }
  }

  async function refreshTasks(filters = {}) {
    if (!session) {
      return;
    }
    setTasksState((current) => ({ ...current, loading: true, error: "" }));
    try {
      const data = await getTasks(session.token, filters);
      setTasksState({ data, loading: false, error: "" });
    } catch (error) {
      setTasksState({ data: null, loading: false, error: error.message });
    }
  }

  async function refreshUsers() {
    if (!session || session.user.role !== "admin") {
      setUsersState({ data: [], loading: false, error: "" });
      return;
    }
    setUsersState((current) => ({ ...current, loading: true, error: "" }));
    try {
      const data = await getUsers(session.token);
      setUsersState({ data, loading: false, error: "" });
    } catch (error) {
      setUsersState({ data: [], loading: false, error: error.message });
    }
  }

  async function handleCreateObservation(payload) {
    if (!session) {
      return;
    }
    await createObservation(session.token, payload);
    await refreshObservations();
    await refreshDashboard();
  }

  async function loadObservationDetail(id) {
    if (!session) {
      return { observation: null, tasks: [] };
    }

    const [observation, taskList, activity, comments, attachments] = await Promise.all([
      getObservation(session.token, id),
      getTasks(session.token, { observation_id: id, limit: 50 }),
      getObservationActivity(session.token, id),
      getObservationComments(session.token, id),
      getObservationAttachments(session.token, id)
    ]);

    return {
      observation,
      tasks: taskList.items,
      activity,
      comments,
      attachments
    };
  }

  async function handleUpdateObservation(id, payload) {
    if (!session) {
      return;
    }
    await updateObservation(session.token, id, payload);
    await refreshObservations();
    await refreshDashboard();
  }

  async function handleCreateObservationComment(id, payload) {
    if (!session) {
      return;
    }
    await createObservationComment(session.token, id, payload);
  }

  async function handleCreateObservationAttachment(id, file) {
    if (!session) {
      return;
    }
    await createObservationAttachment(session.token, id, file);
  }

  async function handleCreateTask(payload) {
    if (!session) {
      return;
    }
    await createTask(session.token, payload);
    await refreshTasks();
    await refreshDashboard();
  }

  async function handleUpdateTask(id, payload) {
    if (!session) {
      return;
    }
    await updateTask(session.token, id, payload);
    await refreshTasks();
    await refreshDashboard();
  }

  if (!session) {
    return (
      <LoginPanel
        error={authError}
        loading={authLoading}
        onLogin={handleLogin}
        onRegister={handleRegister}
      />
    );
  }

  return (
    <Shell
      activeView={activeView}
      onChangeView={setActiveView}
      onLogout={handleLogout}
      user={session.user}
    >
      {activeView === "dashboard" ? (
        <DashboardView
          data={dashboardState.data}
          error={dashboardState.error}
          loading={dashboardState.loading}
        />
      ) : null}

      {activeView === "observations" ? (
        <ObservationsView
          data={observationsState.data}
          error={observationsState.error}
          loading={observationsState.loading}
          onCreateAttachment={handleCreateObservationAttachment}
          onCreate={handleCreateObservation}
          onCreateComment={handleCreateObservationComment}
          onLoadObservationDetail={loadObservationDetail}
          onRefresh={refreshObservations}
          onUpdateObservation={handleUpdateObservation}
        />
      ) : null}

      {activeView === "tasks" ? (
        <TasksView
          data={tasksState.data}
          error={tasksState.error}
          isAdmin={session.user.role === "admin"}
          loading={tasksState.loading}
          users={usersState.data}
          usersError={usersState.error}
          onCreate={handleCreateTask}
          onRefresh={refreshTasks}
          onUpdate={handleUpdateTask}
        />
      ) : null}

      {activeView === "users" && session.user.role === "admin" ? (
        <UsersView
          error={usersState.error}
          loading={usersState.loading}
          users={usersState.data}
        />
      ) : null}
    </Shell>
  );
}
