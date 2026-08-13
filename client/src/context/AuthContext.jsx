import { createContext, useContext, useEffect, useRef, useState } from "react";
import api from "../services/api";
import { useToast } from "./ToastContext";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const isLoggedInRef = useRef(false);

  useEffect(() => {
    isLoggedInRef.current = !!user;
  }, [user]);

  useEffect(() => {
    const token = localStorage.getItem("prepwise_token");
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get("/auth/me")
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem("prepwise_token"))
      .finally(() => setLoading(false));
  }, []);

  // Fired by the axios response interceptor (services/api.js) on any 401 from an
  // expired/invalid token. Dropping `user` to null causes ProtectedRoute to send
  // the user back to /login instead of leaving them stuck on a broken page.
  // showToast is called directly here (not nested inside the setUser updater)
  // and guarded by a ref rather than reading `user` in closure, since several
  // requests can 401 in quick succession and we only want one toast for it.
  useEffect(() => {
    function handleExpired() {
      if (isLoggedInRef.current) {
        isLoggedInRef.current = false;
        showToast("Your session expired. Please log in again.", "info");
      }
      setUser(null);
    }
    window.addEventListener("prepwise:session-expired", handleExpired);
    return () => window.removeEventListener("prepwise:session-expired", handleExpired);
  }, [showToast]);

  async function login(email, password) {
    const timezoneOffsetMinutes = new Date().getTimezoneOffset();
    const res = await api.post("/auth/login", { email, password, timezoneOffsetMinutes });
    localStorage.setItem("prepwise_token", res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  async function register(name, email, password) {
    const timezoneOffsetMinutes = new Date().getTimezoneOffset();
    const res = await api.post("/auth/register", { name, email, password, timezoneOffsetMinutes });
    localStorage.setItem("prepwise_token", res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  function logout() {
    localStorage.removeItem("prepwise_token");
    setUser(null);
  }

  async function refreshUser() {
    const res = await api.get("/auth/me");
    setUser(res.data.user);
    return res.data.user;
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
