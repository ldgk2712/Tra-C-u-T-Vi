import { createHash } from 'node:crypto';
import { GoogleAuth } from 'google-auth-library';
import type { AiPrompt } from './prompts';

export interface CachedReading { text: string; model: string }
export interface ReadingCache {
  get(key: string): Promise<CachedReading | null>;
  set(key: string, value: CachedReading): Promise<void>;
}

/**
 * Khóa là mã băm của toàn bộ yêu cầu gửi AI. Hai người có cùng lá số dùng chung một bài,
 * tài liệu lưu không chứa ai là chủ, và đổi prompt hay quy tắc an sao thì bài cũ tự hết hiệu lực.
 */
export const cacheKey = (prompt: AiPrompt) => createHash('sha256').update(JSON.stringify(prompt)).digest('hex');

export function memoryCache(size = 200): ReadingCache {
  const items = new Map<string, CachedReading>();
  return {
    async get(key) { return items.get(key) ?? null; },
    async set(key, value) {
      items.delete(key);
      items.set(key, value);
      if (items.size > size) items.delete(items.keys().next().value!);
    },
  };
}

const DAY = 86_400_000;
const TTL_DAYS = 180;

/** Kho dùng chung trong Firestore, chỉ máy chủ đọc và ghi (rules chặn mọi trình duyệt). */
export function firestoreCache({ projectId, databaseId, env, now = Date.now }: { projectId: string; databaseId: string; env: NodeJS.ProcessEnv; now?: () => number }): ReadingCache {
  const emulator = env.FIRESTORE_EMULATOR_HOST;
  const auth = emulator ? null : new GoogleAuth({
    scopes: 'https://www.googleapis.com/auth/datastore',
    // Không đặt thì dùng danh tính sẵn có của Cloud Run hoặc GOOGLE_APPLICATION_CREDENTIALS.
    ...(env.FIREBASE_SERVICE_ACCOUNT ? { credentials: JSON.parse(env.FIREBASE_SERVICE_ACCOUNT) } : {}),
  });
  const base = `${emulator ? `http://${emulator}` : 'https://firestore.googleapis.com'}/v1/projects/${projectId}/databases/${databaseId}/documents/aiCache`;

  async function call(key: string, init: RequestInit = {}) {
    const token = auth ? await auth.getAccessToken() : 'owner';
    return fetch(`${base}/${key}`, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(4000) });
  }
  return {
    async get(key) {
      const response = await call(key);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error(`Firestore ${response.status}`);
      const { fields } = await response.json() as { fields: Record<string, { stringValue?: string; timestampValue?: string }> };
      if (!fields.text?.stringValue || Date.parse(fields.expireAt?.timestampValue ?? '') < now()) return null;
      return { text: fields.text.stringValue, model: fields.model?.stringValue ?? '' };
    },
    async set(key, { text, model }) {
      const stamp = (ms: number) => ({ timestampValue: new Date(ms).toISOString() });
      const response = await call(key, {
        method: 'PATCH',
        body: JSON.stringify({ fields: { text: { stringValue: text }, model: { stringValue: model }, createdAt: stamp(now()), expireAt: stamp(now() + TTL_DAYS * DAY) } }),
      });
      if (!response.ok) throw new Error(`Firestore ${response.status}`);
    },
  };
}

/** Bộ nhớ trước, kho chung sau. Kho chung hỏng thì chỉ mất lợi ích cache, không làm hỏng việc luận giải. */
export function layeredCache(near: ReadingCache, far: ReadingCache, log: (message: string) => void = console.warn): ReadingCache {
  const quiet = (what: string) => (error: unknown) => { log(`[cache] ${what}: ${(error as Error).message}`); return null; };
  return {
    async get(key) {
      const hit = await near.get(key);
      if (hit) return hit;
      const found = await far.get(key).catch(quiet('đọc'));
      if (found) await near.set(key, found);
      return found;
    },
    async set(key, value) {
      await near.set(key, value);
      await far.set(key, value).catch(quiet('ghi'));
    },
  };
}
