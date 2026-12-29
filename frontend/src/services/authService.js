const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";
const STORAGE_KEY = "dentalcare_auth";
let refreshInFlight = null;

function readAuth() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

function saveAuth(data) {
  const current = readAuth();
  const next = {
    token: data.token,
    username: data.username || current?.username,
    fullName: data.fullName || current?.fullName || data.username || current?.username,
    role: (data.role || current?.role || "").replace(/^ROLE_/, ""),
  };
  if (!next.token || !next.username || !next.role) {
    throw new Error("Invalid authentication response from server");
  }
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent("dentalcare:token-refreshed", { detail: next }));
  return next;
}

async function parseResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export async function loginRequest(username, password) {
  const response = await fetch(`${API_URL}/api/auth/login`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: username.trim(), password }),
  });
  return parseResponse(response);
}

export function refreshAccessToken() {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      const response = await fetch(`${API_URL}/api/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      const data = await parseResponse(response);
      return saveAuth(data);
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export async function logoutRequest() {
  await fetch(`${API_URL}/api/auth/logout`, {
    method: "POST",
    credentials: "include",
  });
}

export function getAuthHeaders() {
  const auth = readAuth();
  return auth?.token ? { Authorization: `Bearer ${auth.token}` } : {};
}

// Use for protected API calls. A 401 gets one silent refresh and one retry.
// If there is no local login marker, never attempt a refresh.
export async function authenticatedFetch(url, options = {}) {
  const auth = readAuth();
  const send = (token) => fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  let response = await send(auth?.token);
  if (response.status !== 401 || !auth?.token) return response;

  try {
    const refreshed = await refreshAccessToken();
    response = await send(refreshed.token);
    if (response.status === 401) {
      sessionStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new Event("dentalcare:session-expired"));
    }
    return response;
  } catch (error) {
    sessionStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event("dentalcare:session-expired"));
    throw error;
  }
}

export { API_URL };


export async function getAdminSetupStatus() {
  const response = await fetch(`${API_URL}/api/auth/setup-status`);
  return parseResponse(response);
}

export async function createFirstAdmin(details) {
  const response = await fetch(`${API_URL}/api/auth/setup-admin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(details),
  });
  return parseResponse(response);
}

export async function getDemoUsers() {
  const response = await fetch(`${API_URL}/api/auth/demo-users`);
  return parseResponse(response);
}

export async function demoLoginRequest(username) {
  const response = await fetch(`${API_URL}/api/auth/demo-login`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
  });
  return parseResponse(response);
}
