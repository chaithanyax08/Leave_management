import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    sessionStorage.removeItem("leave-token");
    setUser(null);
  }, []);

  useEffect(() => {
    const token = sessionStorage.getItem("leave-token");
    if (!token) {
      setLoading(false);
      return;
    }

    api("/auth/me")
      .then(({ user: currentUser }) => setUser(currentUser))
      .catch(() => logout())
      .finally(() => setLoading(false));
  }, [logout]);

  useEffect(() => {
    window.addEventListener("leave:unauthorized", logout);
    return () => window.removeEventListener("leave:unauthorized", logout);
  }, [logout]);

  const signIn = useCallback(async (endpoint, credentials) => {
    const result = await api(endpoint, { method: "POST", body: JSON.stringify(credentials) });
    sessionStorage.setItem("leave-token", result.token);
    setUser(result.user);
    return result.user;
  }, []);

  const value = useMemo(() => ({ user, loading, signIn, logout }), [user, loading, signIn, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
