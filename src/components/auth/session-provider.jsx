"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  getCurrentUser,
  signIn as apiSignIn,
  signOut as apiSignOut,
  signUp as apiSignUp,
} from "@/lib/auth";

const AuthContext = createContext(null);

export function SessionProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setStatus("loading");
    try {
      const current = await getCurrentUser();
      setUser(current);
      setStatus(current ? "authenticated" : "unauthenticated");
      setError(null);
    } catch (err) {
      setUser(null);
      setStatus("unauthenticated");
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(
    async (credentials) => {
      const result = await apiSignIn(credentials);
      await refresh();
      return result;
    },
    [refresh]
  );

  const register = useCallback(
    async (details) => {
      const result = await apiSignUp(details);
      await refresh();
      return result;
    },
    [refresh]
  );

  const logout = useCallback(async () => {
    try {
      await apiSignOut();
    } finally {
      setUser(null);
      setStatus("unauthenticated");
    }
  }, []);

  const value = useMemo(
    () => ({ user, status, error, refresh, login, register, logout }),
    [user, status, error, refresh, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useSession() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useSession must be used inside SessionProvider");
  return context;
}
