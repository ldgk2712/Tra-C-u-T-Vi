import { trimReadings, type Profile, type ProfileInput, type SavedReading } from './profiles';

const KEY = 'astrotuvi.profiles.v1';

export function listLocal(): Profile[] {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function write(profiles: Profile[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(profiles));
  } catch {
    throw new Error('Trình duyệt không cho lưu thêm dữ liệu trên thiết bị này.');
  }
}

export function createLocal(input: ProfileInput): Profile {
  const profile: Profile = { ...input, id: `m-${crypto.randomUUID?.() ?? Date.now().toString(36)}`, source: 'local', createdAt: new Date().toISOString(), readings: {} };
  write([profile, ...listLocal()]);
  return profile;
}

export const updateLocal = (id: string, patch: Partial<Profile>) => write(listLocal().map((p) => (p.id === id ? { ...p, ...patch } : p)));
export const removeLocal = (id: string) => write(listLocal().filter((p) => p.id !== id));

export function saveLocalReading(id: string, key: string, reading: SavedReading) {
  const current = listLocal().find((p) => p.id === id);
  if (current) updateLocal(id, { readings: trimReadings({ ...current.readings, [key]: reading }).kept });
}
