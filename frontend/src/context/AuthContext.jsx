import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("legalease_user") || "null"); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("legalease_token");
    if (!token) { setLoading(false); return; }
    let cancelled = false;
    async function loadMe() {
      try { const { data } = await api.get("/auth/me"); if (!cancelled) persistUser(data.user); }
      catch { if (!cancelled) logout(); }
      finally { if (!cancelled) setLoading(false); }
    }
    loadMe();
    return () => { cancelled = true; };
  }, []);

  function persistUser(nextUser) {
    localStorage.setItem("legalease_user", JSON.stringify(nextUser));
    setUser(nextUser);
  }
  function save(data) { localStorage.setItem("legalease_token", data.token); persistUser(data.user); }
  function updateUser(nextUser) { persistUser(nextUser); }
  async function login(values) { const { data } = await api.post("/auth/login", values); save(data); }
  async function register(values) { const { data } = await api.post("/auth/register", values); save(data); }
  async function deleteAccount() { await api.delete("/auth/profile"); logout(); }
  function logout() { localStorage.removeItem("legalease_token"); localStorage.removeItem("legalease_user"); setUser(null); }

  return <AuthContext.Provider value={{ user, loading, login, register, updateUser, deleteAccount, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
