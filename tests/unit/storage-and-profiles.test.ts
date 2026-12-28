import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';
import { createApp } from '../../server/app';
import { EMULATOR, clerkDomainFromPublishableKey, verifyIdToken } from '../../server/auth';
import { createNodeSqliteClient, sqlDocuments, sqlProfileStore, type Fields } from '../../server/db';
import { documentCache } from '../../server/readingCache';
import { HOURS } from '../../src/core/constants';

const servers: { close: () => void }[] = [];
after(() => { for (const s of servers) s.close(); });

function makeToken(sub: string, email: string) {
  const b64 = (v: object) => Buffer.from(JSON.stringify(v)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub, email, email_verified: true, iat: now, exp: now + 3600 })}.emu`;
}

async function startSqlApp() {
  const sql = await createNodeSqliteClient(':memory:');
  const app = createApp({
    ai: { configured: false, stream: async function* () {} },
    cache: documentCache(sqlDocuments(sql)('aiCache')),
    profiles: sqlProfileStore(sql),
    projectId: 'astrotuvi-test',
    loadKeys: EMULATOR,
  });
  const server = app.listen(0, '127.0.0.1');
  servers.push(server);
  await new Promise((r) => server.once('listening', r));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const req = async (path: string, token: string | null, method = 'GET', body?: unknown) => {
    const res = await fetch(url + path, {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    return { status: res.status, data: (await res.json().catch(() => null)) as Record<string, unknown> | null };
  };
  return { url, req, sql };
}

test('sqlDocuments (SQLite/Turso): kiểu dữ liệu, kiểm soát tranh chấp ghi lạc quan và truy vấn where/latest', async () => {
  const sql = await createNodeSqliteClient(':memory:');
  const docs = sqlDocuments(sql)<Fields>('aiJobs');
  const data = { status: 'queued', at: 1, big: 1_800_000_000_000, flag: true, when: new Date(0), text: 'Có dấu tiếng Việt' };
  assert.equal(await docs.put('a', data, null), true);
  assert.equal(await docs.put('a', data, null), false, 'đã tồn tại');
  const read = (await docs.get('a'))!;
  assert.deepEqual(read.data, data);
  assert.equal(await docs.put('a', { ...data, at: 3 }, read.version), true);
  assert.equal(await docs.put('a', { ...data, at: 9 }, read.version), false, 'người khác vừa sửa');
  await docs.put('b', { ...data, status: 'done', at: 2 });
  assert.deepEqual((await docs.where('status', ['queued', 'review'], 10)).map((d) => d.data.at), [3]);
  assert.deepEqual((await docs.latest('at', 10)).map((d) => d.data.at), [3, 2]);
  assert.equal(await docs.get('khong-co'), null);
});

test('documentCache (SQLite/Turso): ghi, đọc lại và hết hạn sau 180 ngày', async () => {
  let time = Date.now();
  const sql = await createNodeSqliteClient(':memory:');
  const cache = documentCache(sqlDocuments(sql)('aiCache'), () => time);
  assert.equal(await cache.get('k1'), null);
  await cache.set('k1', { text: 'Bài luận có dấu', model: 'm' });
  assert.deepEqual(await cache.get('k1'), { text: 'Bài luận có dấu', model: 'm' });
  time += 181 * 86_400_000;
  assert.equal(await cache.get('k1'), null);
});

test('Clerk JWT RS256: giải mã domain từ publishableKey và xác minh chữ ký / issuer / hạn dùng', async () => {
  const domain = 'test-app.clerk.accounts.dev';
  const pk = `pk_test_${Buffer.from(`${domain}$`).toString('base64')}`;
  assert.equal(clerkDomainFromPublishableKey(pk), domain);
  assert.equal(clerkDomainFromPublishableKey('invalid'), null);

  const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'clerk-k1' };
  const issuer = `https://${domain}`;
  const b64 = (v: object) => Buffer.from(JSON.stringify(v)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const mint = (claims: object) => {
    const h = b64({ alg: 'RS256', kid: 'clerk-k1' });
    const p = b64({ iss: issuer, sub: 'user_123', email: 'an@example.com', email_verified: true, iat: now, exp: now + 300, ...claims });
    const sig = sign('RSA-SHA256', Buffer.from(`${h}.${p}`), privateKey).toString('base64url');
    return `${h}.${p}.${sig}`;
  };
  const loader = async () => ({ 'clerk-k1': jwk });
  assert.deepEqual(await verifyIdToken(mint({}), issuer, loader, { issuer }), { uid: 'user_123', email: 'an@example.com' });
  assert.equal(await verifyIdToken(mint({ iss: 'https://evil.example.com' }), issuer, loader, { issuer }), null);
  assert.equal(await verifyIdToken(mint({ exp: now - 5 }), issuer, loader, { issuer }), null);
});

test('/api/profiles: kiểm tra quyền sở hữu, cô lập người dùng và validation như firestore.rules', async () => {
  const { req } = await startSqlApp();
  const an = makeToken('an', 'an@example.com');
  const binh = makeToken('binh', 'binh@example.com');
  const valid = { name: 'Tôi', dob: '1990-05-15', hour: 'thin', gender: 'Nam giới', viewYear: '2026', analyses: { v2: {} } };

  // Khách chưa đăng nhập bị chặn 401
  assert.equal((await req('/api/profiles', null)).status, 401);
  assert.equal((await req('/api/profiles', null, 'POST', valid)).status, 401);

  // Chủ sở hữu tạo và liệt kê hồ sơ
  const created = await req('/api/profiles', an, 'POST', valid);
  assert.equal(created.status, 201);
  const id = (created.data?.profile as { id: string }).id;
  assert.ok(id);

  // Đủ 12 mã giờ hợp lệ
  for (const h of HOURS) {
    assert.equal((await req('/api/profiles', an, 'POST', { ...valid, hour: h.key })).status, 201);
  }

  // Người khác không thấy, không sửa, không thêm bài luận, không xóa được hồ sơ của An
  const binhList = await req('/api/profiles', binh);
  assert.equal(binhList.status, 200);
  assert.equal((binhList.data?.profiles as unknown[]).length, 0);
  assert.equal((await req(`/api/profiles/${id}`, binh, 'PATCH', { name: 'Hack' })).status, 404);
  assert.equal((await req(`/api/profiles/${id}/readings`, binh, 'PUT', { key: 'k', reading: { text: 'x', at: '2026' } })).status, 404);
  assert.equal((await req(`/api/profiles/${id}`, binh, 'DELETE')).status, 404);

  // Validation đầu vào sai trả 400
  const bads: Record<string, unknown>[] = [
    { name: '' }, { name: 'x'.repeat(101) }, { name: 5 },
    { dob: '15/05/1990' }, { dob: '1990-13-01' }, { dob: '1990-02-31' },
    { hour: 'Thìn' }, { gender: 'khác' }, { admin: true }, { uid: 'binh' }, { createdAt: '2020' },
  ];
  for (const bad of bads) {
    assert.equal((await req('/api/profiles', an, 'POST', { ...valid, ...bad })).status, 400, JSON.stringify(bad));
  }

  // Không đổi được uid / createdAt hay thêm trường lạ khi PATCH
  assert.equal((await req(`/api/profiles/${id}`, an, 'PATCH', { uid: 'binh' })).status, 400);
  assert.equal((await req(`/api/profiles/${id}`, an, 'PATCH', { createdAt: '2020' })).status, 400);
  assert.equal((await req(`/api/profiles/${id}`, an, 'PATCH', { admin: true })).status, 400);

  // An lưu bài luận, cập nhật và xóa hồ sơ của mình
  assert.equal((await req(`/api/profiles/${id}/readings`, an, 'PUT', {
    key: 'holistic____2026',
    reading: { text: 'Bài luận', model: 'm', at: '2026-12-28T00:00:00.000Z' },
    dropped: [],
  })).status, 200);
  assert.equal((await req(`/api/profiles/${id}`, an, 'PATCH', { name: 'Tên mới' })).status, 200);
  assert.equal((await req(`/api/profiles/${id}`, an, 'DELETE')).status, 200);
});
