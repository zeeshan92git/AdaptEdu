import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, tokenStore } from '../api/client';
import type { User } from '../types';

interface AuthCtx {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>; // <-- return Promise<User>
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('adaptedu-logout', onLogout);
    if (!tokenStore.get()) setLoading(false);
    else
      api<{ user: User }>('/auth/me')
        .then((d) => setUser(d.user))
        .catch(() => tokenStore.clear())
        .finally(() => setLoading(false));
    return () => window.removeEventListener('adaptedu-logout', onLogout);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const d = await api<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    tokenStore.set(d.token);
    setUser(d.user);
    return d.user; // <-- return the user directly from the API response
  }, []);


  const register = useCallback(async (name: string, email: string, password: string) => {
    const d = await api<{ token: string; user: User }>('/auth/register', { method: 'POST', body: { name, email, password } });
    tokenStore.set(d.token);
    setUser(d.user);
  }, []);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
