import { createHash } from 'node:crypto';
import type { Documents } from './db';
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

/** Kho dùng chung lưu trong cơ sở dữ liệu máy chủ (Turso / SQLite), chỉ máy chủ đọc và ghi. */
export function documentCache(docs: Documents, now: () => number = Date.now): ReadingCache {
  return {
    async get(key) {
      const data = (await docs.get(key))?.data;
      if (!data?.text || !(data.expireAt instanceof Date) || data.expireAt.getTime() < now()) return null;
      return { text: String(data.text), model: String(data.model ?? '') };
    },
    async set(key, { text, model }) {
      await docs.put(key, { text, model, createdAt: new Date(now()), expireAt: new Date(now() + TTL_DAYS * DAY) });
    },
  };
}

/** @deprecated Dùng `documentCache`. */
export const firestoreCache = documentCache;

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
