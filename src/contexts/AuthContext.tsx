import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AuthUser } from '../services/authClient';

const loadAuth = () => import('../services/authClient');

interface AuthValue {
  user: AuthUser | null;
  /** true cho tới khi biết chắc người dùng đã đăng nhập hay chưa. */
  loading: boolean;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  token: () => Promise<string | null>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth cần nằm trong AuthProvider');
  return value;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribe = () => {};
    let cancelled = false;
    // Chờ trang vẽ xong rồi mới tải dịch vụ đăng nhập, để không làm chậm lần tải đầu.
    const timer = setTimeout(async () => {
      try {
        const auth = await loadAuth();
        if (cancelled) return;
        const stop = await auth.subscribeAuth((next) => {
          if (!cancelled) { setUser(next); setLoading(false); }
        });
        if (cancelled) { stop(); return; }
        unsubscribe = stop;
      } catch {
        if (!cancelled) setLoading(false);
      }
    }, 0);
    return () => { cancelled = true; clearTimeout(timer); unsubscribe(); };
  }, []);

  const signIn = useCallback(async () => {
    const auth = await loadAuth();
    await auth.signIn();
  }, []);

  const signOut = useCallback(async () => {
    const auth = await loadAuth();
    await auth.signOut();
  }, []);

  const token = useCallback(async () => {
    if (!user) return null;
    try {
      return await (await loadAuth()).getAuthToken();
    } catch {
      return null;
    }
  }, [user]);

  const value = useMemo(() => ({ user, loading, signIn, signOut, token }), [user, loading, signIn, signOut, token]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
