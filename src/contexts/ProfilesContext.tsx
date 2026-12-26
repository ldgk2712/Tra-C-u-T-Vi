import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createLocal, listLocal, removeLocal, saveLocalReading, updateLocal } from '../services/localProfiles';
import { clearPendingJobs } from '../services/pendingJobs';
import { SAMPLE, SAMPLE_ID, sameBirth, trimReadings, type Profile, type ProfileInput, type SavedReading } from '../services/profiles';
import { useAuth } from './AuthContext';

const cloud = () => import('../services/cloudProfiles');

interface ProfilesValue {
  profiles: Profile[];
  status: 'loading' | 'ready' | 'error';
  reload: () => void;
  find: (id: string) => Profile | undefined;
  create: (input: ProfileInput) => Promise<{ profile: Profile; cloudFailed: boolean }>;
  update: (profile: Profile, input: ProfileInput) => Promise<void>;
  remove: (profile: Profile) => Promise<void>;
  saveReading: (id: string, key: string, reading: SavedReading) => Promise<void>;
  /** Chuyển hồ sơ đang lưu trên trình duyệt lên tài khoản. */
  moveToAccount: () => Promise<number>;
}

const ProfilesContext = createContext<ProfilesValue | null>(null);

export function useProfiles() {
  const value = useContext(ProfilesContext);
  if (!value) throw new Error('useProfiles cần nằm trong ProfilesProvider');
  return value;
}

export function ProfilesProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid;
  const [local, setLocal] = useState<Profile[]>(listLocal);
  const [remote, setRemote] = useState<Profile[]>([]);
  const [status, setStatus] = useState<ProfilesValue['status']>('loading');
  const [attempt, setAttempt] = useState(0);
  // Bài luận của lá số mẫu chỉ giữ trong phiên này.
  const [sample, setSample] = useState(SAMPLE);

  useEffect(() => {
    if (authLoading) return;
    setRemote([]);
    if (!uid) { setStatus('ready'); return; }
    let cancelled = false;
    setStatus('loading');
    cloud().then((c) => c.listCloud(uid)).then(
      (list) => { if (!cancelled) { setRemote(list); setStatus('ready'); } },
      (error) => { console.error('Không tải được hồ sơ', error); if (!cancelled) setStatus('error'); },
    );
    return () => { cancelled = true; };
  }, [uid, authLoading, attempt]);

  // Hồ sơ trên trình duyệt có thể đổi ở một tab khác.
  useEffect(() => {
    const sync = () => setLocal(listLocal());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const profiles = useMemo(() => [...remote, ...local].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [remote, local]);
  const find = useCallback((id: string) => (id === SAMPLE_ID ? sample : profiles.find((p) => p.id === id)), [profiles, sample]);

  const create = useCallback(async (input: ProfileInput) => {
    if (uid) {
      try {
        const profile = await (await cloud()).createCloud(uid, input);
        setRemote((list) => [profile, ...list]);
        return { profile, cloudFailed: false };
      } catch (error) {
        console.error('Không lưu được lên tài khoản', error);
      }
    }
    const profile = createLocal(input);
    setLocal(listLocal());
    return { profile, cloudFailed: Boolean(uid) };
  }, [uid]);

  const update = useCallback(async (profile: Profile, input: ProfileInput) => {
    const clear = !sameBirth(profile, input);
    if (clear) clearPendingJobs(profile.id);
    const next = { ...profile, ...input, readings: clear ? {} : profile.readings };
    if (profile.source === 'cloud') {
      await (await cloud()).updateCloud(profile.id, input, clear);
      setRemote((list) => list.map((p) => (p.id === profile.id ? next : p)));
    } else {
      updateLocal(profile.id, next);
      setLocal(listLocal());
    }
  }, []);

  const remove = useCallback(async (profile: Profile) => {
    clearPendingJobs(profile.id);
    if (profile.source === 'cloud') {
      await (await cloud()).removeCloud(profile.id);
      setRemote((list) => list.filter((p) => p.id !== profile.id));
    } else {
      removeLocal(profile.id);
      setLocal(listLocal());
    }
  }, []);

  const saveReading = useCallback(async (id: string, key: string, reading: SavedReading) => {
    const profile = find(id);
    if (!profile) return;
    const { kept, dropped } = trimReadings({ ...profile.readings, [key]: reading });
    const apply = (list: Profile[]) => list.map((p) => (p.id === id ? { ...p, readings: kept } : p));
    if (id === SAMPLE_ID) { setSample((s) => ({ ...s, readings: kept })); return; }
    if (profile.source === 'cloud') {
      setRemote(apply);
      await (await cloud()).saveCloudReading(id, key, reading, dropped.filter((k) => !profile.readings[k]?.legacy));
    } else {
      setLocal(apply);
      saveLocalReading(id, key, reading);
    }
  }, [find]);

  const moveToAccount = useCallback(async () => {
    if (!uid) return 0;
    const { createCloud } = await cloud();
    let moved = 0;
    try {
      for (const p of listLocal()) {
        const { name, dob, hour, gender, readings } = p;
        const saved = await createCloud(uid, { name, dob, hour, gender }, readings);
        removeLocal(p.id);
        setRemote((list) => [saved, ...list]);
        moved++;
      }
    } finally {
      setLocal(listLocal());
    }
    return moved;
  }, [uid]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const value = useMemo(
    () => ({ profiles, status: authLoading ? 'loading' as const : status, reload, find, create, update, remove, saveReading, moveToAccount }),
    [profiles, status, authLoading, reload, find, create, update, remove, saveReading, moveToAccount],
  );
  return <ProfilesContext.Provider value={value}>{children}</ProfilesContext.Provider>;
}
