import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { installFetchInterceptor, setAuthToken, registerRefreshCallback, registerLogoutCallback } from '@/lib/auth-fetch';
import { apiBaseUrl } from '@/lib/api-security';
import { jwtDecode } from 'jwt-decode';

interface User { [key: string]: unknown; }
interface Session { accessToken: string; expiresAt: number; user: User; }
interface AuthContextValue {
  accessToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  refreshSession: () => Promise<boolean>;
}
const AuthContext = createContext<AuthContextValue | undefined>(undefined);

async function withSessionLock<T>(action: () => Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request('keytickets-session', { signal: AbortSignal.timeout(30_000) }, action) : action();
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setLoading] = useState(true);
  const pendingRefresh = useRef<Promise<boolean> | null>(null);
  const generation = useRef(0);
  const clear = useCallback(() => { setAuthToken(null); setSession(null); }, []);
  const accept = useCallback((data: { accessToken: string; expiresIn: number }) => {
    if (!data.accessToken || !Number.isFinite(data.expiresIn) || data.expiresIn <= 0) return false;
    const user = jwtDecode<User>(data.accessToken);
    setAuthToken(data.accessToken);
    setSession({ accessToken: data.accessToken, expiresAt: Date.now() + data.expiresIn * 1000, user });
    return true;
  }, []);
  const refreshSession = useCallback((): Promise<boolean> => {
    if (pendingRefresh.current) return pendingRefresh.current;
    const currentGeneration = generation.current;
    pendingRefresh.current = withSessionLock(async () => {
      try {
        const response = await fetch(`${apiBaseUrl().href}/Auth/Refresh`, { method: 'POST', credentials: 'include', signal: AbortSignal.timeout(15_000) });
        if (generation.current !== currentGeneration) return false;
        if (!response.ok) { clear(); return false; }
        return accept(await response.json());
      } catch { if (generation.current === currentGeneration) clear(); return false; }
    }).catch(() => { if (generation.current === currentGeneration) clear(); return false; })
      .finally(() => { pendingRefresh.current = null; });
    return pendingRefresh.current;
  }, [accept, clear]);
  const logout = useCallback(() => {
    generation.current++;
    clear();
    void withSessionLock(() => fetch(`${apiBaseUrl().href}/Auth/Logout`, { method: 'POST', credentials: 'include', keepalive: true })).catch(() => {});
  }, [clear]);
  const login = useCallback(async (email: string, password: string) => {
    generation.current++;
    if (pendingRefresh.current) await pendingRefresh.current;
    try {
      const response = await withSessionLock(() => fetch(`${apiBaseUrl().href}/Auth/Login`, {
        method: 'POST', credentials: 'include', signal: AbortSignal.timeout(15_000), headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      }));
      if (!response.ok) return false;
      return accept(await response.json());
    } catch { return false; }
  }, [accept]);

  useEffect(() => {
    // Delete credentials persisted by previous versions. The refresh token now lives in an HttpOnly cookie.
    try { localStorage.removeItem('auth'); sessionStorage.removeItem('auth'); } catch { /* Storage can be disabled. */ }
    installFetchInterceptor();
    registerRefreshCallback(refreshSession);
    registerLogoutCallback(clear);
    void refreshSession().finally(() => setLoading(false));
  }, [refreshSession, clear]);

  useEffect(() => {
    if (!session) return;
    const refresh = window.setTimeout(() => { void refreshSession(); }, Math.max(1000, session.expiresAt - Date.now() - 60_000));
    const expiry = window.setTimeout(clear, Math.max(0, session.expiresAt - Date.now()));
    return () => { window.clearTimeout(refresh); window.clearTimeout(expiry); };
  }, [session, refreshSession, clear]);

  const roles = session?.user['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ?? session?.user.role;
  const isAdmin = (Array.isArray(roles) ? roles : [roles]).includes('admin');
  return <AuthContext.Provider value={{ accessToken: session?.accessToken ?? null, user: session?.user ?? null,
    isAuthenticated: !!session, isAdmin, isLoading, login, logout, refreshSession }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
