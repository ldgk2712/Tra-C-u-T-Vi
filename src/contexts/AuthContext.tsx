import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { User } from 'firebase/auth';

const loadFirebase = () => import('../services/firebase');

interface AuthValue {
  user: User | null;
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

const MESSAGES: Record<string, string> = {
  'auth/popup-blocked': 'Trình duyệt đã chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên rồi thử lại.',
  'auth/network-request-failed': 'Không kết nối được dịch vụ đăng nhập. Hãy kiểm tra mạng.',
  'auth/unauthorized-domain': 'Tên miền này chưa được phép đăng nhập. Quản trị viên cần thêm tên miền trong Firebase.',
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubscribe = () => {};
    let cancelled = false;
    // Chờ trang vẽ xong rồi mới tải Firebase, để không làm chậm lần tải đầu.
    const timer = setTimeout(async () => {
      try {
        const { auth, onAuthStateChanged } = await loadFirebase();
        if (cancelled) return;
        unsubscribe = onAuthStateChanged(auth, (next) => { setUser(next); setLoading(false); }, () => setLoading(false));
      } catch {
        setLoading(false);
      }
    }, 0);
    return () => { cancelled = true; clearTimeout(timer); unsubscribe(); };
  }, []);

  const signIn = useCallback(async () => {
    const { auth, GoogleAuthProvider, signInWithPopup } = await loadFirebase();
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (error) {
      const code = (error as { code?: string }).code ?? '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return;
      throw new Error(MESSAGES[code] ?? 'Đăng nhập chưa thành công. Vui lòng thử lại.');
    }
  }, []);

  const signOut = useCallback(async () => {
    const firebase = await loadFirebase();
    await firebase.signOut(firebase.auth);
  }, []);

  const token = useCallback(async () => (user ? user.getIdToken().catch(() => null) : null), [user]);

  const value = useMemo(() => ({ user, loading, signIn, signOut, token }), [user, loading, signIn, signOut, token]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
