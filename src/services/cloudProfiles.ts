import { getAuthToken } from './authClient';
import { readReadings, type Profile, type ProfileInput, type SavedReading } from './profiles';

interface RawCloudProfile {
  id: string;
  name?: string;
  dob?: string;
  hour: Profile['hour'];
  gender: Profile['gender'];
  viewYear?: string;
  createdAt?: string;
  analyses?: Parameters<typeof readReadings>[0];
}

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await getAuthToken();
  if (!token) throw new Error('Hãy đăng nhập để đồng bộ hồ sơ.');
  const res = await fetch(`/api/profiles${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as { error?: string } | null;
    throw new Error(data?.error ?? `Lỗi máy chủ (${res.status})`);
  }
  return (await res.json()) as T;
}

function toProfile(data: RawCloudProfile): Profile {
  const createdAt = typeof data.createdAt === 'string' ? data.createdAt : '';
  const viewYear = Number(/\d{4}/.exec(String(data.viewYear))?.[0]) || new Date().getFullYear();
  return {
    id: data.id,
    source: 'cloud',
    name: data.name ?? '',
    dob: data.dob ?? '',
    hour: data.hour,
    gender: data.gender,
    createdAt,
    readings: readReadings(data.analyses, viewYear, createdAt),
  };
}

export async function listCloud(_uid: string): Promise<Profile[]> {
  const { profiles } = await api<{ profiles: RawCloudProfile[] }>('');
  return profiles.map(toProfile).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createCloud(_uid: string, input: ProfileInput, readings: Record<string, SavedReading> = {}): Promise<Profile> {
  const { profile } = await api<{ profile: RawCloudProfile }>('', {
    method: 'POST',
    body: JSON.stringify({ ...input, viewYear: String(new Date().getFullYear()), analyses: { v2: readings } }),
  });
  return toProfile(profile);
}

export async function updateCloud(id: string, input: ProfileInput, clearReadings: boolean): Promise<void> {
  await api(`/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ ...input, clearReadings }),
  });
}

export async function removeCloud(id: string): Promise<void> {
  await api(`/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function saveCloudReading(id: string, key: string, reading: SavedReading, dropped: string[]): Promise<void> {
  await api(`/${encodeURIComponent(id)}/readings`, {
    method: 'PUT',
    body: JSON.stringify({ key, reading, dropped }),
  });
}
