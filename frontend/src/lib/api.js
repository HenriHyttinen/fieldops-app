const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8001";

async function request(path, options = {}) {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...options.headers
    },
    method: options.method || "GET",
    body: options.body ? (isFormData ? options.body : JSON.stringify(options.body)) : undefined
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new Error(payload?.detail || "Request failed");
  }

  return payload;
}

export async function login(credentials) {
  return request("/api/auth/login", {
    method: "POST",
    body: credentials
  });
}

export async function registerUser(user) {
  return request("/api/auth/register", {
    method: "POST",
    body: user
  });
}

export async function getDashboard(token) {
  return request("/api/dashboard", { token });
}

export async function getObservations(token, filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      params.set(key, value);
    }
  });
  const suffix = params.toString() ? `?${params}` : "";
  return request(`/api/observations${suffix}`, { token });
}

export async function getObservation(token, id) {
  return request(`/api/observations/${id}`, { token });
}

export async function getObservationActivity(token, id) {
  return request(`/api/observations/${id}/activity`, { token });
}

export async function getObservationComments(token, id) {
  return request(`/api/observations/${id}/comments`, { token });
}

export async function getObservationAttachments(token, id) {
  return request(`/api/observations/${id}/attachments`, { token });
}

export async function createObservationComment(token, id, payload) {
  return request(`/api/observations/${id}/comments`, {
    method: "POST",
    token,
    body: payload
  });
}

export async function createObservationAttachment(token, id, file) {
  const form = new FormData();
  form.append("file", file);
  return request(`/api/observations/${id}/attachments`, {
    method: "POST",
    token,
    body: form
  });
}

export async function createObservation(token, payload) {
  return request("/api/observations", {
    method: "POST",
    token,
    body: payload
  });
}

export async function updateObservation(token, id, payload) {
  return request(`/api/observations/${id}`, {
    method: "PATCH",
    token,
    body: payload
  });
}

export async function getTasks(token, filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== "" && value !== null && value !== undefined) {
      params.set(key, value);
    }
  });
  const suffix = params.toString() ? `?${params}` : "";
  return request(`/api/tasks${suffix}`, { token });
}

export async function getUsers(token) {
  return request("/api/users", { token });
}

export async function createTask(token, payload) {
  return request("/api/tasks", {
    method: "POST",
    token,
    body: payload
  });
}

export async function updateTask(token, id, payload) {
  return request(`/api/tasks/${id}`, {
    method: "PATCH",
    token,
    body: payload
  });
}
