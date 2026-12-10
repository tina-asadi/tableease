import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, getToken, setToken } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(!getToken());

  useEffect(() => {
    if (!getToken()) return;
    api.me().then(setUser).catch(() => setToken(null)).finally(() => setReady(true));
  }, []);

  const signIn = useCallback(async (username, password) => {
    const r = await api.login({ username, password });
    setToken(r.token); setUser(r.user); return r.user;
  }, []);
  const signUp = useCallback(async (b) => {
    const r = await api.register(b);
    setToken(r.token); setUser(r.user); return r.user;
  }, []);
  const signOut = useCallback(async () => {
    try { await api.logout(); } catch { /* token already invalid */ }
    setToken(null); setUser(null);
  }, []);

  return <Ctx.Provider value={{ user, ready, signIn, signUp, signOut, isStaff: user?.role === 'staff' }}>{children}</Ctx.Provider>;
}
