import { GoogleAuth } from 'google-auth-library';

export type Fields = Record<string, string | number | boolean | Date>;
export interface Stored<T> { data: T; version: string }

/** Một collection chỉ máy chủ dùng. Đủ cho cache và hàng đợi, nên không cần thêm firebase-admin. */
export interface Documents<T extends Fields = Fields> {
  get(id: string): Promise<Stored<T> | null>;
  /** `version` là bản đã đọc, null nghĩa là phải chưa tồn tại. Trả về false nếu người khác vừa sửa trước. */
  put(id: string, data: T, version?: string | null): Promise<boolean>;
  /** Các tài liệu có `field` bằng một trong `values`. */
  where(field: string, values: string[], limit: number): Promise<Stored<T>[]>;
  latest(field: string, limit: number): Promise<Stored<T>[]>;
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
    async where(field, values, limit) { return all().filter((s) => values.includes(String(s.data[field]))).slice(0, limit); },
    async latest(field, limit) { return all().sort((a, b) => Number(b.data[field]) - Number(a.data[field])).slice(0, limit); },
  };
}

type Value = { stringValue?: string; integerValue?: string; doubleValue?: number; booleanValue?: boolean; timestampValue?: string };
interface RawDoc { fields?: Record<string, Value>; updateTime: string }

const encode = (v: Fields[string]): Value => {
  if (v instanceof Date) return { timestampValue: v.toISOString() };
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  return { stringValue: v };
};
const decode = (v: Value): Fields[string] => {
  if (v.timestampValue !== undefined) return new Date(v.timestampValue);
  if (v.integerValue !== undefined) return Number(v.integerValue);
  return v.stringValue ?? v.booleanValue ?? v.doubleValue ?? '';
};

export function firestore({ projectId, databaseId, env }: { projectId: string; databaseId: string; env: NodeJS.ProcessEnv }) {
  const emulator = env.FIRESTORE_EMULATOR_HOST;
  const auth = emulator ? null : new GoogleAuth({
    scopes: 'https://www.googleapis.com/auth/datastore',
    // Không đặt thì dùng danh tính sẵn có của Cloud Run hoặc GOOGLE_APPLICATION_CREDENTIALS.
    ...(env.FIREBASE_SERVICE_ACCOUNT ? { credentials: JSON.parse(env.FIREBASE_SERVICE_ACCOUNT) } : {}),
  });
  const name = `projects/${projectId}/databases/${databaseId}/documents`;
  const root = `${emulator ? `http://${emulator}` : 'https://firestore.googleapis.com'}/v1/${name}`;

  async function call(path: string, method = 'GET', body?: object) {
    const token = auth ? await auth.getAccessToken() : 'owner';
    return fetch(root + path, {
      method, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      ...(body && { body: JSON.stringify(body) }), signal: AbortSignal.timeout(5000),
    });
  }

  return function documents<T extends Fields>(collection: string): Documents<T> {
    const read = (doc: RawDoc): Stored<T> => ({
      data: Object.fromEntries(Object.entries(doc.fields ?? {}).map(([k, v]) => [k, decode(v)])) as T,
      version: doc.updateTime,
    });
    async function query(rest: object) {
      const response = await call(':runQuery', 'POST', { structuredQuery: { from: [{ collectionId: collection }], ...rest } });
      if (!response.ok) throw new Error(`Firestore ${response.status}`);
      return (await response.json() as { document?: RawDoc }[]).flatMap((r) => (r.document ? [read(r.document)] : []));
    }
    return {
      async get(id) {
        const response = await call(`/${collection}/${id}`);
        if (response.status === 404) return null;
        if (!response.ok) throw new Error(`Firestore ${response.status}`);
        return read(await response.json() as RawDoc);
      },
      async put(id, data, version) {
        const response = await call(':commit', 'POST', { writes: [{
          update: { name: `${name}/${collection}/${id}`, fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, encode(v)])) },
          ...(version !== undefined && { currentDocument: version === null ? { exists: false } : { updateTime: version } }),
        }] });
        if (response.ok) return true;
        const reason = (await response.json().catch(() => null) as { error?: { status?: string } } | null)?.error?.status ?? '';
        if (version !== undefined && ['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'ABORTED', 'NOT_FOUND'].includes(reason)) return false;
        throw new Error(`Firestore ${response.status}`);
      },
      where: (field, values, limit) => query({
        where: { fieldFilter: { field: { fieldPath: field }, op: 'IN', value: { arrayValue: { values: values.map(encode) } } } }, limit,
      }),
      latest: (field, limit) => query({ orderBy: [{ field: { fieldPath: field }, direction: 'DESCENDING' }], limit }),
    };
  };
}
