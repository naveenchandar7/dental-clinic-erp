import { createContext, useContext, useEffect, useMemo, useState } from "react";
import {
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

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const handleSessionExpired = () => setAuth(null);
    window.addEventListener("dentalcare:session-expired", handleSessionExpired);

    refreshAccessToken()
      .then((freshAuth) => {
        if (active) setAuth(freshAuth);
      })
      .catch(() => {
        sessionStorage.removeItem(STORAGE_KEY);
        if (active) setAuth(null);
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });
    return () => {
      active = false;
      window.removeEventListener("dentalcare:session-expired", handleSessionExpired);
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

  const logout = async () => {
    try {
      await logoutRequest();
    } finally {
      sessionStorage.removeItem(STORAGE_KEY);
      setAuth(null);
    }
  };

  const value = useMemo(
    () => ({
      auth,
      authLoading,
      login,
      logout,
      isAuthenticated: Boolean(auth?.token),
    }),
    [auth, authLoading]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
