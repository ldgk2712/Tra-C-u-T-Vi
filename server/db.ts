import { randomUUID } from 'node:crypto';

export type Fields = Record<string, string | number | boolean | Date>;
export interface Stored<T> { data: T; version: string }

/** Giao diện document chung cho cache và hàng đợi (thay thế Firestore). */
export interface Documents<T extends Fields = Fields> {
  get(id: string): Promise<Stored<T> | null>;
  /** `version` là bản đã đọc, null nghĩa là phải chưa tồn tại. Trả về false nếu người khác vừa sửa trước. */
  put(id: string, data: T, version?: string | null): Promise<boolean>;
  /** Các tài liệu có `field` bằng một trong `values`. */
  where(field: string, values: string[], limit: number): Promise<Stored<T>[]>;
  latest(field: string, limit: number): Promise<Stored<T>[]>;
}

export interface ProfileRecord {
  id: string;
  uid: string;
  name: string;
  dob: string;
  hour: string;
  gender: string;
  viewYear: string;
  createdAt: string;
  analyses: Record<string, unknown>;
}

export interface ProfileStore {
  listByUid(uid: string): Promise<ProfileRecord[]>;
  create(uid: string, input: Omit<ProfileRecord, 'id' | 'uid'>): Promise<ProfileRecord>;
  update(uid: string, id: string, patch: Partial<Pick<ProfileRecord, 'name' | 'dob' | 'hour' | 'gender' | 'viewYear'>>, clearReadings: boolean): Promise<boolean>;
  remove(uid: string, id: string): Promise<boolean>;
  saveReading(uid: string, id: string, key: string, reading: Record<string, unknown>, dropped: string[]): Promise<boolean>;
}

export interface SqlResult {
  rows: Record<string, unknown>[];
  rowsAffected: number;
}

export interface SqlClient {
  execute(sql: string, args?: (string | number | null)[]): Promise<SqlResult>;
}

const SCHEMA_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS kv_documents (
    collection TEXT NOT NULL,
    id TEXT NOT NULL,
    data_json TEXT NOT NULL,
    version TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    PRIMARY KEY (collection, id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_kv_col_updated ON kv_documents(collection, updated_at DESC)`,
  `CREATE TABLE IF NOT EXISTS profiles (
    id TEXT PRIMARY KEY,
    uid TEXT NOT NULL,
    name TEXT NOT NULL,
    dob TEXT NOT NULL,
    hour TEXT NOT NULL,
    gender TEXT NOT NULL,
    view_year TEXT NOT NULL,
    created_at TEXT NOT NULL,
    analyses_json TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_profiles_uid_created ON profiles(uid, created_at DESC)`,
];

const initCache = new WeakMap<SqlClient, Promise<void>>();

function ensureSchema(client: SqlClient): Promise<void> {
  let promise = initCache.get(client);
  if (!promise) {
    promise = (async () => {
      for (const stmt of SCHEMA_STATEMENTS) {
        await client.execute(stmt);
      }
    })().catch((err) => {
      initCache.delete(client);
      throw err;
    });
    initCache.set(client, promise);
  }
  return promise;
}

/** Kết nối Turso qua HTTP/fetch thuần JS (`@libsql/client/web`) — chạy mượt trên Vercel serverless. */
export async function createTursoWebClient(url: string, authToken?: string): Promise<SqlClient> {
  const { createClient } = await import('@libsql/client/web');
  const normalizedUrl = url.startsWith('libsql://') ? `https://${url.slice('libsql://'.length)}` : url;
  const client = createClient({ url: normalizedUrl, ...(authToken ? { authToken } : {}) });
  return {
    async execute(sql, args = []) {
      const res = await client.execute({ sql, args });
      const rows = res.rows.map((row) => {
        const obj: Record<string, unknown> = {};
        for (const col of res.columns) obj[col] = row[col];
        return obj;
      });
      return { rows, rowsAffected: Number(res.rowsAffected ?? 0) };
    },
  };
}

/** Kết nối SQLite nội bộ (`node:sqlite`, tích hợp sẵn Node 22+/24+/26+) cho chạy local & kiểm thử. */
export async function createNodeSqliteClient(filename: string): Promise<SqlClient> {
  const sqlite = await import('node:sqlite');
  const cleanPath = filename.startsWith('file:') ? filename.slice('file:'.length) : filename;
  const db = new sqlite.DatabaseSync(cleanPath);
  return {
    async execute(sql, args = []) {
      const stmt = db.prepare(sql);
      const isSelect = /^\s*(SELECT|PRAGMA|WITH)\b/i.test(sql);
      if (isSelect) {
        const rows = stmt.all(...args) as Record<string, unknown>[];
        return { rows: rows.map((r) => ({ ...r })), rowsAffected: 0 };
      }
      const res = stmt.run(...args) as { changes?: number };
      return { rows: [], rowsAffected: Number(res.changes ?? 0) };
    },
  };
}

export async function createSqlClientFromEnv(env: NodeJS.ProcessEnv): Promise<SqlClient | null> {
  const tursoUrl = env.TURSO_DATABASE_URL?.trim();
  if (tursoUrl) {
    if (tursoUrl === ':memory:' || tursoUrl.startsWith('file:')) {
      return createNodeSqliteClient(tursoUrl);
    }
    return createTursoWebClient(tursoUrl, env.TURSO_AUTH_TOKEN?.trim());
  }
  const sqlitePath = env.SQLITE_PATH?.trim();
  if (sqlitePath) {
    return createNodeSqliteClient(sqlitePath);
  }
  return null;
}

/** Bọc lazy init để `buildApp(env)` giữ đồng bộ (tương thích CJS Vercel serverless). */
export function lazySqlClientFromEnv(env: NodeJS.ProcessEnv): SqlClient | null {
  const hasDb = Boolean(env.TURSO_DATABASE_URL?.trim() || env.SQLITE_PATH?.trim());
  if (!hasDb) return null;
  let clientPromise: Promise<SqlClient> | null = null;
  const resolve = (): Promise<SqlClient> => {
    if (!clientPromise) {
      clientPromise = createSqlClientFromEnv(env).then((c) => {
        if (!c) throw new Error('Không khởi tạo được kết nối cơ sở dữ liệu.');
        return c;
      }).catch((err) => {
        clientPromise = null;
        throw err;
      });
    }
    return clientPromise;
  };
  return {
    async execute(sql, args = []) {
      const client = await resolve();
      return client.execute(sql, args);
    },
  };
}

const DATE_TAG = '__astrotuvi_date';

function serializeFields(data: Fields): string {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    out[k] = v instanceof Date ? { [DATE_TAG]: v.toISOString() } : v;
  }
  return JSON.stringify(out);
}

function deserializeFields<T extends Fields>(raw: string): T {
  const parsed = JSON.parse(raw) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(parsed)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && DATE_TAG in v && typeof (v as Record<string, unknown>)[DATE_TAG] === 'string') {
      out[k] = new Date((v as Record<string, string>)[DATE_TAG]);
    } else {
      out[k] = v;
    }
  }
  return out as T;
}

function fieldSortValue(value: Fields[string] | undefined): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  if (typeof value === 'boolean') return value ? 1 : 0;
  return Number(value) || 0;
}

export function memoryDocuments<T extends Fields>(): Documents<T> {
  const items = new Map<string, Stored<T>>();
  let counter = 0;
  const all = () => [...items.values()].map((s) => ({ ...s, data: { ...s.data } }));
  return {
    async get(id) { const s = items.get(id); return s ? { ...s, data: { ...s.data } } : null; },
    async put(id, data, version) {
      if (version !== undefined && (items.get(id)?.version ?? null) !== version) return false;
      items.set(id, { data: { ...data }, version: String(++counter) });
      return true;
    },
    async where(field, values, limit) {
      return all().filter((s) => values.includes(String(s.data[field]))).slice(0, limit);
    },
    async latest(field, limit) {
      return all().sort((a, b) => fieldSortValue(b.data[field]) - fieldSortValue(a.data[field])).slice(0, limit);
    },
  };
}

/** Collection lưu trong SQLite / Turso (libSQL), có kiểm soát tranh chấp ghi lạc quan bằng `version`. */
export function sqlDocuments(client: SqlClient) {
  return function documents<T extends Fields>(collection: string): Documents<T> {
    return {
      async get(id) {
        await ensureSchema(client);
        const res = await client.execute(
          'SELECT data_json, version FROM kv_documents WHERE collection = ? AND id = ? LIMIT 1',
          [collection, id],
        );
        const row = res.rows[0];
        if (!row) return null;
        return { data: deserializeFields<T>(String(row.data_json)), version: String(row.version) };
      },
      async put(id, data, version) {
        await ensureSchema(client);
        const dataJson = serializeFields(data);
        const nextVersion = randomUUID();
        const now = Date.now();
        if (version === null) {
          const res = await client.execute(
            'INSERT INTO kv_documents (collection, id, data_json, version, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(collection, id) DO NOTHING',
            [collection, id, dataJson, nextVersion, now],
          );
          return res.rowsAffected === 1;
        }
        if (typeof version === 'string') {
          const res = await client.execute(
            'UPDATE kv_documents SET data_json = ?, version = ?, updated_at = ? WHERE collection = ? AND id = ? AND version = ?',
            [dataJson, nextVersion, now, collection, id, version],
          );
          return res.rowsAffected === 1;
        }
        await client.execute(
          `INSERT INTO kv_documents (collection, id, data_json, version, updated_at)
           VALUES (?, ?, ?, ?, ?)
           ON CONFLICT(collection, id) DO UPDATE SET data_json = excluded.data_json, version = excluded.version, updated_at = excluded.updated_at`,
          [collection, id, dataJson, nextVersion, now],
        );
        return true;
      },
      async where(field, values, limit) {
        if (!values.length || limit <= 0) return [];
        await ensureSchema(client);
        const safeField = /^[A-Za-z_][A-Za-z0-9_]*$/.test(field) ? field : null;
        if (safeField) {
          const placeholders = values.map(() => '?').join(', ');
          const res = await client.execute(
            `SELECT data_json, version FROM kv_documents
             WHERE collection = ? AND CAST(json_extract(data_json, '$.' || ?) AS TEXT) IN (${placeholders})
             LIMIT ?`,
            [collection, safeField, ...values, limit],
          );
          return res.rows.map((row) => ({
            data: deserializeFields<T>(String(row.data_json)),
            version: String(row.version),
          }));
        }
        const res = await client.execute(
          'SELECT data_json, version FROM kv_documents WHERE collection = ?',
          [collection],
        );
        return res.rows
          .map((row) => ({ data: deserializeFields<T>(String(row.data_json)), version: String(row.version) }))
          .filter((s) => values.includes(String(s.data[field])))
          .slice(0, limit);
      },
      async latest(field, limit) {
        if (limit <= 0) return [];
        await ensureSchema(client);
        const res = await client.execute(
          'SELECT data_json, version FROM kv_documents WHERE collection = ?',
          [collection],
        );
        return res.rows
          .map((row) => ({ data: deserializeFields<T>(String(row.data_json)), version: String(row.version) }))
          .sort((a, b) => fieldSortValue(b.data[field]) - fieldSortValue(a.data[field]))
          .slice(0, limit);
      },
    };
  };
}

function cloneRecord(r: ProfileRecord): ProfileRecord {
  return { ...r, analyses: JSON.parse(JSON.stringify(r.analyses)) as Record<string, unknown> };
}

function parseAnalyses(raw: unknown): Record<string, unknown> {
  try {
    const parsed = JSON.parse(String(raw ?? '{}')) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export function memoryProfileStore(): ProfileStore {
  const items = new Map<string, ProfileRecord>();
  return {
    async listByUid(uid) {
      return [...items.values()]
        .filter((r) => r.uid === uid)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map(cloneRecord);
    },
    async create(uid, input) {
      const record: ProfileRecord = { ...input, id: randomUUID(), uid, analyses: JSON.parse(JSON.stringify(input.analyses ?? {})) };
      items.set(record.id, record);
      return cloneRecord(record);
    },
    async update(uid, id, patch, clearReadings) {
      const existing = items.get(id);
      if (!existing || existing.uid !== uid) return false;
      items.set(id, {
        ...existing,
        ...patch,
        analyses: clearReadings ? {} : existing.analyses,
      });
      return true;
    },
    async remove(uid, id) {
      const existing = items.get(id);
      if (!existing || existing.uid !== uid) return false;
      items.delete(id);
      return true;
    },
    async saveReading(uid, id, key, reading, dropped) {
      const existing = items.get(id);
      if (!existing || existing.uid !== uid) return false;
      const v2 = { ...(existing.analyses.v2 && typeof existing.analyses.v2 === 'object' ? (existing.analyses.v2 as Record<string, unknown>) : {}) };
      for (const k of dropped) delete v2[k];
      v2[key] = reading;
      items.set(id, { ...existing, analyses: { ...existing.analyses, v2 } });
      return true;
    },
  };
}

export function sqlProfileStore(client: SqlClient): ProfileStore {
  return {
    async listByUid(uid) {
      await ensureSchema(client);
      const res = await client.execute(
        'SELECT id, uid, name, dob, hour, gender, view_year, created_at, analyses_json FROM profiles WHERE uid = ? ORDER BY created_at DESC',
        [uid],
      );
      return res.rows.map((r) => ({
        id: String(r.id),
        uid: String(r.uid),
        name: String(r.name),
        dob: String(r.dob),
        hour: String(r.hour),
        gender: String(r.gender),
        viewYear: String(r.view_year),
        createdAt: String(r.created_at),
        analyses: parseAnalyses(r.analyses_json),
      }));
    },
    async create(uid, input) {
      await ensureSchema(client);
      const id = randomUUID();
      const analyses = input.analyses && typeof input.analyses === 'object' ? input.analyses : {};
      await client.execute(
        `INSERT INTO profiles (id, uid, name, dob, hour, gender, view_year, created_at, analyses_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, uid, input.name, input.dob, input.hour, input.gender, input.viewYear, input.createdAt, JSON.stringify(analyses)],
      );
      return { ...input, id, uid, analyses };
    },
    async update(uid, id, patch, clearReadings) {
      await ensureSchema(client);
      const sets: string[] = [];
      const args: (string | number | null)[] = [];
      if (patch.name !== undefined) { sets.push('name = ?'); args.push(patch.name); }
      if (patch.dob !== undefined) { sets.push('dob = ?'); args.push(patch.dob); }
      if (patch.hour !== undefined) { sets.push('hour = ?'); args.push(patch.hour); }
      if (patch.gender !== undefined) { sets.push('gender = ?'); args.push(patch.gender); }
      if (patch.viewYear !== undefined) { sets.push('view_year = ?'); args.push(patch.viewYear); }
      if (clearReadings) { sets.push('analyses_json = ?'); args.push('{}'); }
      if (!sets.length) {
        const probe = await client.execute('SELECT id FROM profiles WHERE id = ? AND uid = ? LIMIT 1', [id, uid]);
        return probe.rows.length > 0;
      }
      args.push(id, uid);
      const res = await client.execute(
        `UPDATE profiles SET ${sets.join(', ')} WHERE id = ? AND uid = ?`,
        args,
      );
      return res.rowsAffected === 1;
    },
    async remove(uid, id) {
      await ensureSchema(client);
      const res = await client.execute('DELETE FROM profiles WHERE id = ? AND uid = ?', [id, uid]);
      return res.rowsAffected === 1;
    },
    async saveReading(uid, id, key, reading, dropped) {
      await ensureSchema(client);
      const cur = await client.execute(
        'SELECT analyses_json FROM profiles WHERE id = ? AND uid = ? LIMIT 1',
        [id, uid],
      );
      const row = cur.rows[0];
      if (!row) return false;
      const analyses = parseAnalyses(row.analyses_json);
      const prevV2 = analyses.v2 && typeof analyses.v2 === 'object' && !Array.isArray(analyses.v2)
        ? (analyses.v2 as Record<string, unknown>)
        : {};
      const nextV2: Record<string, unknown> = { ...prevV2 };
      for (const k of dropped) delete nextV2[k];
      nextV2[key] = reading;
      const nextAnalyses = { ...analyses, v2: nextV2 };
      const res = await client.execute(
        'UPDATE profiles SET analyses_json = ? WHERE id = ? AND uid = ?',
        [JSON.stringify(nextAnalyses), id, uid],
      );
      return res.rowsAffected === 1;
    },
  };
}
