import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
  demoLoginRequest,
  loginRequest,
  logoutRequest,
  refreshAccessToken,
} from "../services/authService.js";

const AuthContext = createContext(null);
const STORAGE_KEY = "dentalcare_auth";

function readStoredAuth() {
  try {
    return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null");
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

// The browser only reads exp to decide whether a refresh is needed.
// The backend remains responsible for validating the JWT signature.
function isAccessTokenExpired(token) {
  try {
    const payload = token.split(".")[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const claims = JSON.parse(atob(payload));
    return !claims.exp || claims.exp * 1000 <= Date.now() + 5000;
  } catch {
    return true;
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const handleSessionExpired = () => {
      sessionStorage.removeItem(STORAGE_KEY);
      if (active) setAuth(null);
    };
    const handleTokenRefreshed = (event) => {
      if (active && event.detail) setAuth(event.detail);
    };

    window.addEventListener("dentalcare:session-expired", handleSessionExpired);
    window.addEventListener("dentalcare:token-refreshed", handleTokenRefreshed);

    const restoreSession = async () => {
      const storedAuth = readStoredAuth();

      // No local login marker means this is a logged-out browser.
      // Do not call /refresh just because the app mounted.
      if (!storedAuth?.token || !storedAuth?.username || !storedAuth?.role) {
        if (active) {
          setAuth(null);
          setAuthLoading(false);
        }
        return;
      }

      // Keep a still-valid access token. Refresh only when it is expired.
      if (!isAccessTokenExpired(storedAuth.token)) {
        if (active) {
          setAuth(storedAuth);
          setAuthLoading(false);
        }
        return;
      }

      try {
        const freshAuth = await refreshAccessToken();
        if (active) setAuth(freshAuth);
      } catch {
        sessionStorage.removeItem(STORAGE_KEY);
        if (active) setAuth(null);
      } finally {
        if (active) setAuthLoading(false);
      }
    };

    restoreSession();

    return () => {
      active = false;
      window.removeEventListener("dentalcare:session-expired", handleSessionExpired);
      window.removeEventListener("dentalcare:token-refreshed", handleTokenRefreshed);
    };
  }, []);

  const login = async (username, password) => {
    const data = await loginRequest(username, password);
    if (!data.token || !data.username || !data.role) {
      throw new Error("Invalid login response from server");
    }

    const authData = {
      token: data.token,
      username: data.username,
      fullName: data.fullName || data.username,
      role: data.role.replace(/^ROLE_/, ""),
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(authData));
    setAuth(authData);
    return authData;
  };

  const demoLogin = async (username) => {
    const data = await demoLoginRequest(username);
    if (!data.token || !data.username || !data.role) {
      throw new Error("Invalid login response from server");
    }
    const authData = {
      token: data.token,
      username: data.username,
      fullName: data.fullName || data.username,
      role: data.role.replace(/^ROLE_/, ""),
    };
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(authData));
    setAuth(authData);
    return authData;
  };

  const logout = async () => {
    // Clear the local login marker immediately so no later code can try
    // to refresh this logged-out browser session.
    sessionStorage.removeItem(STORAGE_KEY);
    setAuth(null);
    try {
      await logoutRequest();
    } catch {
      // The user is still logged out locally if the server is unavailable.
    }
  };

  const value = useMemo(
    () => ({
      auth,
      authLoading,
      login,
      demoLogin,
      logout,
      isAuthenticated: Boolean(auth?.token),
    }),
    [auth, authLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
