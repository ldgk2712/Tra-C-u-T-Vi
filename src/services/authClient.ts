export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

const EMULATOR = import.meta.env.VITE_FIREBASE_EMULATOR === '1' || import.meta.env.VITE_AUTH_EMULATOR === '1';
const EMU_KEY = 'astrotuvi.auth.emulator';

const b64url = (value: unknown) =>
  btoa(unescape(encodeURIComponent(JSON.stringify(value))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

type Listener = (user: AuthUser | null) => void;
const listeners = new Set<Listener>();
const emit = (user: AuthUser | null) => {
  for (const cb of listeners) cb(user);
};

function readEmulatorUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(EMU_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthUser>;
    return typeof parsed.uid === 'string' && parsed.uid
      ? { uid: parsed.uid, email: parsed.email ?? null, displayName: parsed.displayName ?? null }
      : null;
  } catch {
    return null;
  }
}

function mintEmulatorToken(user: AuthUser): string {
  const now = Math.floor(Date.now() / 1000);
  const head = b64url({ alg: 'none', typ: 'JWT' });
  const body = b64url({
    sub: user.uid,
    email: user.email,
    email_verified: true,
    iat: now,
    exp: now + 3600,
  });
  return `${head}.${body}.emu`;
}

if (EMULATOR && typeof window !== 'undefined') {
  // Kiểm thử đăng nhập cục bộ không cần cửa sổ OAuth hay Firebase Emulator.
  Object.assign(window, {
    emulatorSignIn: async (sub: string) => {
      const user: AuthUser = { uid: sub, email: `${sub}@example.com`, displayName: sub };
      try { localStorage.setItem(EMU_KEY, JSON.stringify(user)); } catch { /* bỏ qua nếu bị chặn */ }
      emit(user);
      return user;
    },
  });
}

interface ClerkUserLike {
  id: string;
  fullName?: string | null;
  firstName?: string | null;
  primaryEmailAddress?: { emailAddress?: string | null } | null;
}
interface ClerkLike {
  user?: ClerkUserLike | null;
  session?: { getToken: () => Promise<string | null> } | null;
  load: (opts?: Record<string, unknown>) => Promise<void>;
  addListener: (cb: () => void) => () => void;
  openSignIn: (opts?: Record<string, unknown>) => void;
  signOut: () => Promise<void>;
}

let clerkPromise: Promise<ClerkLike | null> | null = null;
let clerkBound = false;

function getBuildPublishableKey(): string | null {
  return (
    (import.meta.env.VITE_CLERK_PUBLISHABLE_KEY as string | undefined)?.trim() ||
    (import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY as string | undefined)?.trim() ||
    null
  );
}

async function resolvePublishableKey(allowFetch: boolean): Promise<string | null> {
  const buildKey = getBuildPublishableKey();
  if (buildKey || !allowFetch) return buildKey;
  try {
    const res = await fetch('/api/auth/config', { cache: 'no-store' });
    if (!res.ok) return null;
    const data = (await res.json()) as { provider?: string; publishableKey?: string | null };
    return data.provider === 'clerk' && data.publishableKey ? data.publishableKey : null;
  } catch {
    return null;
  }
}

function mapClerkUser(user: ClerkUserLike | null | undefined): AuthUser | null {
  if (!user?.id) return null;
  return {
    uid: user.id,
    email: user.primaryEmailAddress?.emailAddress ?? null,
    displayName: user.fullName || user.firstName || null,
  };
}

function getClerk(allowFetch = false): Promise<ClerkLike | null> {
  if (!clerkPromise) {
    clerkPromise = (async () => {
      const key = await resolvePublishableKey(allowFetch);
      if (!key) {
        clerkPromise = null;
        return null;
      }
      const mod = await import('@clerk/clerk-js');
      const ClerkCtor = mod.Clerk as unknown as new (pk: string) => ClerkLike;
      const clerk = new ClerkCtor(key);
      await clerk.load();
      if (!clerkBound) {
        clerkBound = true;
        clerk.addListener(() => emit(mapClerkUser(clerk.user)));
        emit(mapClerkUser(clerk.user));
      }
      return clerk;
    })().catch((err) => {
      clerkPromise = null;
      clerkBound = false;
      throw err;
    });
  }
  return clerkPromise;
}

export async function subscribeAuth(cb: Listener): Promise<() => void> {
  if (EMULATOR) {
    listeners.add(cb);
    cb(readEmulatorUser());
    return () => { listeners.delete(cb); };
  }
  // Không gọi /api/auth/config lúc tải trang nếu chưa cấu hình khóa build-time,
  // để người dùng vẫn lập/xem lá số 100% offline không chạm máy chủ.
  listeners.add(cb);
  const clerk = await getClerk(false);
  cb(clerk ? mapClerkUser(clerk.user) : null);
  return () => { listeners.delete(cb); };
}

export async function signIn(): Promise<void> {
  if (EMULATOR) {
    throw new Error('Chế độ kiểm thử cục bộ chưa chọn tài khoản.');
  }
  const clerk = await getClerk(true);
  if (!clerk) {
    throw new Error('Dịch vụ đăng nhập chưa được cấu hình trên máy chủ.');
  }
  clerk.openSignIn();
}

export async function signOut(): Promise<void> {
  if (EMULATOR) {
    try { localStorage.removeItem(EMU_KEY); } catch { /* bỏ qua */ }
    emit(null);
    return;
  }
  const clerk = await getClerk();
  if (clerk) await clerk.signOut();
}

export async function getAuthToken(): Promise<string | null> {
  if (EMULATOR) {
    const user = readEmulatorUser();
    return user ? mintEmulatorToken(user) : null;
  }
  try {
    const clerk = await getClerk();
    return clerk?.session ? await clerk.session.getToken() : null;
  } catch {
    return null;
  }
}
