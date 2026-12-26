import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';
import { createApp } from '../../server/app';
import { verifyIdToken, type KeyLoader } from '../../server/auth';
import { AiError } from '../../server/ai/types';
import type { Ai, AiEvent, StreamOptions } from '../../server/ai/gateway';
import { memoryCache } from '../../server/readingCache';
import type { AiPrompt } from '../../server/prompts';
import { RateLimiter } from '../../server/rateLimit';

const PROJECT = 'demo';
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const loadKeys: KeyLoader = async () => ({ k1: publicKey.export({ format: 'jwk' }) });

function idToken(claims: object = {}, header: object = {}, key = privateKey) {
  const now = Math.floor(Date.now() / 1000);
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const body = `${part({ alg: 'RS256', kid: 'k1', ...header })}.${part({ aud: PROJECT, iss: `https://securetoken.google.com/${PROJECT}`, sub: 'u1', iat: now - 5, exp: now + 3600, ...claims })}`;
  return `${body}.${sign('RSA-SHA256', Buffer.from(body), key).toString('base64url')}`;
}

const closers: (() => void)[] = [];
after(() => closers.forEach((c) => c()));

async function start(stream: (p: AiPrompt, o: StreamOptions) => AsyncIterable<AiEvent>, limits?: { guest: number; member: number; daily: number }) {
  const prompts: AiPrompt[] = [];
  const ai: Ai = { configured: true, stream: (p, o) => { prompts.push(p); return stream(p, o); } };
  const server = createApp({ ai, projectId: PROJECT, loadKeys, limits, cache: memoryCache() }).listen(0);
  closers.push(() => server.close());
  await new Promise((r) => server.once('listening', r));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const post = async (path: string, body: unknown, headers: Record<string, string> = {}) => {
    const res = await fetch(url + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
    const text = await res.text();
    return { status: res.status, lines: text.trim().split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)) };
  };
  return { url, post, prompts };
}
const PARTS = ['Cung Mệnh có Thiên Cơ, thường được hiểu là ', 'người hay suy nghĩ và thích tìm hiểu [[Thiên Cơ|Mệnh]].'];
const GOOD = PARTS.join('');
async function* ok(): AsyncGenerator<AiEvent> { for (const t of PARTS) yield { t }; yield { model: 'thử' }; }

const birth = { dob: '1990-05-15', hour: 'thin', gender: 'Nam giới' };
const reading = { birth, viewYear: 2026, kind: 'holistic' };

test('health chỉ cho biết trạng thái, không lộ cấu hình', async () => {
  const { url } = await start(ok);
  assert.deepEqual(await (await fetch(`${url}/api/health`)).json(), { status: 'ok', ai: true });
});

test('bài luận được truyền từng phần, có dấu kết thúc, và dùng lại từ bộ nhớ đệm', async () => {
  const { post, prompts } = await start(ok);
  const first = await post('/api/reading', reading);
  assert.deepEqual(first.lines, [...PARTS.map((t) => ({ t })), { done: true, model: 'thử' }]);
  assert.deepEqual((await post('/api/reading', reading)).lines, [{ t: GOOD }, { done: true, model: 'thử' }]);
  assert.equal(prompts.length, 1);
  await post('/api/reading', { ...reading, fresh: true });
  await post('/api/reading', { ...reading, viewYear: 2027 });
  assert.equal(prompts.length, 3);
});

test('prompt dựng từ lá số thật, không chứa tên, ngày sinh hay dữ liệu sao do trình duyệt gửi', async () => {
  const { post, prompts } = await start(ok);
  await post('/api/reading', { ...reading, birth: { ...birth, name: 'Nguyễn Bí Mật' }, palaces: ['SAO GIẢ'] });
  const all = JSON.stringify(prompts[0]);
  assert.match(prompts[0].system, /## Cung Mệnh \(Kỷ Sửu\)\nChính tinh: Thiên Cơ/);
  assert.doesNotMatch(all, /Bí Mật|SAO GIẢ|1990-05-15|15\/0?5\/1990/);
});

test('từ chối dữ liệu sai bằng 400, không gọi AI', async () => {
  const { post, prompts } = await start(ok);
  const bad: [string, unknown][] = [
    ['/api/reading', { ...reading, kind: 'x' }], ['/api/reading', { ...reading, kind: 'deep', topic: 'x.9' }], ['/api/reading', { ...reading, kind: 'palace', topic: 'x' }],
    ['/api/reading', { ...reading, birth: { ...birth, dob: '1990-02-31' } }], ['/api/reading', { ...reading, birth: { ...birth, hour: 'x' } }],
    ['/api/reading', { ...reading, birth: null }], ['/api/reading', { ...reading, viewYear: 'x' }], ['/api/reading', {}], ['/api/reading', '{hỏng'],
    ['/api/chat', { birth, viewYear: 2026 }], ['/api/chat', { birth, viewYear: 2026, messages: [{ role: 'user', text: ' ' }] }],
    ['/api/chat', { birth, viewYear: 2026, messages: [{ role: 'user', text: 'a'.repeat(601) }] }],
    ['/api/chat', { birth, viewYear: 2026, messages: [null] }],
  ];
  for (const [path, body] of bad) {
    const res = await post(path, body);
    assert.equal(res.status, 400, JSON.stringify(body));
    assert.ok(res.lines[0].error);
  }
  assert.equal(prompts.length, 0);
});

test('hội thoại bắt đầu bằng câu của người dùng và giữ tối đa 12 tin', async () => {
  const { post, prompts } = await start(ok);
  const messages = Array.from({ length: 21 }, (_, i) => ({ role: i % 2 ? 'model' : 'user', text: `m${i}` }));
  assert.equal((await post('/api/chat', { birth, viewYear: 2026, messages })).status, 200);
  assert.ok(prompts[0].messages.length <= 12);
  assert.equal(prompts[0].messages[0].role, 'user');
  assert.equal(prompts[0].messages.at(-1)!.text, 'm20');
});

test('lỗi AI: trước khi có chữ thì trả mã lỗi, giữa chừng thì báo trong luồng và không lưu đệm', async () => {
  const before = await start(async function* () { throw new AiError(503, 'chưa bật'); });
  assert.deepEqual(await before.post('/api/reading', reading), { status: 503, lines: [{ error: 'chưa bật' }] });
  const middle = await start(async function* () { yield { t: 'a' }; throw new Error('chi tiết nội bộ'); });
  for (let i = 0; i < 2; i++) {
    const { lines } = await middle.post('/api/reading', reading);
    assert.deepEqual(lines[0], { t: 'a' });
    assert.ok(lines[1].error && !lines[1].error.includes('nội bộ'));
  }
  assert.equal(middle.prompts.length, 2);
});

test('giới hạn lượt: khách, thành viên và tổng trong ngày', async () => {
  const { post } = await start(ok, { guest: 1, member: 2, daily: 100 });
  const ask = (headers = {}) => post('/api/reading', { ...reading, fresh: true }, headers);
  assert.equal((await ask()).status, 200);
  const blocked = await ask({ Authorization: 'Bearer a.b.c' });
  assert.equal(blocked.status, 429);
  assert.match(blocked.lines[0].error, /đăng nhập/);
  const member = { Authorization: `Bearer ${idToken()}` };
  assert.deepEqual([(await ask(member)).status, (await ask(member)).status, (await ask(member)).status], [200, 200, 429]);
  const total = await start(ok, { guest: 9, member: 9, daily: 1 });
  assert.equal((await total.post('/api/reading', reading)).status, 200);
  assert.equal((await total.post('/api/reading', { ...reading, fresh: true })).status, 429);
});

test('cửa sổ giới hạn mở lại sau khi hết giờ', () => {
  let now = 0;
  const limiter = new RateLimiter(1000, () => now);
  assert.equal(limiter.take('a', 1), 0);
  assert.equal(limiter.take('a', 1), 1);
  now = 1000;
  assert.equal(limiter.take('a', 1), 0);
});

test('chỉ nhận ID token Firebase hợp lệ của đúng dự án', async () => {
  const check = (t: string) => verifyIdToken(t, PROJECT, loadKeys);
  const past = Math.floor(Date.now() / 1000) - 10;
  assert.deepEqual(await check(idToken()), { uid: 'u1', email: null });
  assert.equal((await check(idToken({ email: 'A@b.c', email_verified: true })))?.email, 'a@b.c');
  assert.equal((await check(idToken({ email: 'a@b.c', email_verified: false })))?.email, null);
  const other = generateKeyPairSync('rsa', { modulusLength: 2048 }).privateKey;
  for (const bad of ['', 'a.b', 'a.b.c', idToken({ aud: 'khác' }), idToken({ iss: 'x' }), idToken({ exp: past }), idToken({ sub: '' }), idToken({}, { alg: 'none' }), idToken({}, { kid: 'k2' }), idToken({}, {}, other)]) {
    assert.equal(await check(bad), null);
  }
});

test('đổi nhà cung cấp giữa chừng: trình duyệt được báo bỏ phần cũ, chỉ bài cuối được lưu', async () => {
  const { post } = await start(async function* () { yield { t: 'hỏng' }; yield { reset: true }; yield* ok(); });
  assert.deepEqual((await post('/api/reading', reading)).lines.slice(0, 2), [{ t: 'hỏng' }, { reset: true }]);
  assert.deepEqual((await post('/api/reading', reading)).lines, [{ t: GOOD }, { done: true, model: 'thử' }]);
});

test('bài có nhiều căn cứ sai không được lưu cho người sau', async () => {
  const { post, prompts } = await start(async function* () { yield { t: `${GOOD} [[Sao Lạ|Mệnh]] [[Sao Kỳ|Mệnh]]` }; yield { model: 'x' }; });
  await post('/api/reading', reading);
  await post('/api/reading', reading);
  assert.equal(prompts.length, 2);
});

test('câu hỏi được che thông tin cá nhân trước khi rời máy chủ', async () => {
  const { post, prompts } = await start(ok);
  await post('/api/chat', { birth, viewYear: 2026, messages: [{ role: 'user', text: 'Tôi tên là Trần Văn Nam, số 0912 345 678, sinh 15/05/1990, a.b@c.vn. Cung Phúc Đức nói gì?' }] });
  assert.equal(prompts[0].messages[0].text, 'Tôi tên là [tên], số [số], sinh [ngày], [email]. Cung Phúc Đức nói gì?');
});
