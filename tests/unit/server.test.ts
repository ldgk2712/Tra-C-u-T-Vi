import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';
import { createApp } from '../../server/app';
import { anonymizeText } from '../../server/anonymize';
import { verifyIdToken, type KeyLoader } from '../../server/auth';
import { AiError } from '../../server/ai/types';
import type { Ai, AiEvent, StreamOptions } from '../../server/ai/gateway';
import { memoryCache } from '../../server/readingCache';
import type { AiPrompt } from '../../server/prompts';
import { RateLimiter } from '../../server/rateLimit';
import { RULESET_VERSION } from '../../src/core/rules';
import { streamChat } from '../../src/services/ai';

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

test('API miền /api/v1/*: chart (dương + âm nhuận + bỏ PII), palace, horoscope, knowledge, rules', async () => {
  const { url } = await start(ok);
  const postJson = async (path: string, body: unknown) => {
    const res = await fetch(url + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return { status: res.status, data: await res.json() as Record<string, unknown> };
  };

  // /api/v1/chart dương lịch + bỏ tên PII
  const solarRes = await postJson('/api/v1/chart', {
    birth: { ...birth, name: 'Nguyễn Bí Mật' },
    viewYear: 2026,
    level: 'advanced',
  });
  assert.equal(solarRes.status, 200);
  assert.equal(solarRes.data.rulesetVersion, RULESET_VERSION);
  assert.doesNotMatch(JSON.stringify(solarRes.data), /Bí Mật/);
  assert.ok(Array.isArray(solarRes.data.patterns));

  // /api/v1/chart âm lịch tháng nhuận (1/2 nhuận 2023 = 22/03/2023 dương)
  const lunarRes = await postJson('/api/v1/chart', {
    birth: { dob: '2023-02-01', calendar: 'lunar', leapMonth: true, hour: 'thin', gender: 'Nam giới' },
    viewYear: 2026,
  });
  assert.equal(lunarRes.status, 200);
  const lunarChart = lunarRes.data.chart as { info: { solar: { day: number; month: number; year: number }; lunar: { leap: boolean } } };
  assert.deepEqual(lunarChart.info.solar, { day: 22, month: 3, year: 2023 });
  assert.equal(lunarChart.info.lunar.leap, true);

  // Tháng nhuận không tồn tại → 400
  const badLeap = await postJson('/api/v1/chart', {
    birth: { dob: '2023-03-01', calendar: 'lunar', leapMonth: true, hour: 'thin', gender: 'Nam giới' },
    viewYear: 2026,
  });
  assert.equal(badLeap.status, 400);

  // /api/v1/palace
  const palaceRes = await postJson('/api/v1/palace', { birth, viewYear: 2026, palace: 'Mệnh', level: 'advanced' });
  assert.equal(palaceRes.status, 200);
  assert.equal((palaceRes.data.palace as { name: string }).name, 'Mệnh');
  assert.equal((palaceRes.data.flyingTuHoa as unknown[]).length, 4);
  assert.equal((await postJson('/api/v1/palace', { birth, viewYear: 2026 })).status, 400);

  // /api/v1/horoscope (kèm toYear quét nhiều năm)
  const horoRes = await postJson('/api/v1/horoscope', { birth, viewYear: 2026, toYear: 2030, level: 'advanced' });
  assert.equal(horoRes.status, 200);
  assert.equal(horoRes.data.rulesetVersion, RULESET_VERSION);
  assert.equal((horoRes.data.annual as { viewYear: number }).viewYear, 2026);
  assert.equal((horoRes.data.decade as { daiVanTuHoa: unknown[] }).daiVanTuHoa.length, 4);
  assert.equal((horoRes.data.yearlyRange as { years: unknown[] }).years.length, 5);
  assert.equal((await postJson('/api/v1/horoscope', { birth, viewYear: 2026, toYear: 2055 })).status, 400);

  // /api/v1/knowledge (mục lục, tìm kiếm, category sai → 400)
  const catalogRes = await fetch(`${url}/api/v1/knowledge`);
  assert.equal(catalogRes.status, 200);
  const catalog = await catalogRes.json() as { counts: { stars: number; palaces: number; patterns: number } };
  assert.ok(catalog.counts.stars >= 110);
  assert.equal(catalog.counts.palaces, 13);
  assert.equal(catalog.counts.patterns, 23);

  const searchRes = await fetch(`${url}/api/v1/knowledge?category=star&q=${encodeURIComponent('Thiên Cơ')}&level=advanced`);
  assert.equal(searchRes.status, 200);
  const hits = await searchRes.json() as { name: string }[];
  assert.ok(hits.some((h) => h.name === 'Thiên Cơ'));

  const badCat = await fetch(`${url}/api/v1/knowledge?category=invalid`);
  assert.equal(badCat.status, 400);

  // /api/v1/chart với tùy chọn v2.2.0 (calendarSource, menhChuMode, thanChuMode) và báo lỗi khi sai giá trị
  const v22Res = await postJson('/api/v1/chart', {
    birth: { dob: '1984-06-15', hour: 'thin', gender: 'Nam giới' },
    viewYear: 2026,
    calendarSource: 'astronomical_utc7',
    menhChuMode: 'menh_branch_khuc',
    thanChuMode: 'ty_linh',
  });
  assert.equal(v22Res.status, 200);
  assert.equal((v22Res.data.chart as { info: { thanChu: string } }).info.thanChu, 'Linh Tinh');
  const badCal = await postJson('/api/v1/chart', { birth, viewYear: 2026, calendarSource: 'invalid' });
  assert.equal(badCal.status, 400);

  // /api/v1/rules
  const rulesRes = await fetch(`${url}/api/v1/rules`);
  assert.equal(rulesRes.status, 200);
  const rulesBody = await rulesRes.json() as { version: string; summary: { totalRules: number }; rules: unknown[] };
  assert.equal(rulesBody.version, RULESET_VERSION);
  assert.equal(rulesBody.summary.totalRules, 15);
  assert.equal(rulesBody.rules.length, 15);
});

test('bảo mật: chặn JWT 4 phần và quá 4096 ký tự, giới hạn tra cứu cache 429, security headers, chặn body mảng [1,2,3]', async () => {
  // 1. JWT 4 phần và JWT > 4096 ký tự bị từ chối
  assert.equal(await verifyIdToken('a.b.c.d', PROJECT, loadKeys), null);
  assert.equal(await verifyIdToken(`${idToken()}.extra`, PROJECT, loadKeys), null);
  const oversized = idToken({ padding: 'x'.repeat(4200) });
  assert.ok(oversized.length > 4096);
  assert.equal(await verifyIdToken(oversized, PROJECT, loadKeys), null);

  // 2. Security headers trên /api/health và /api/v1/rules
  const { url, post, prompts } = await start(ok);
  for (const path of ['/api/health', '/api/v1/rules']) {
    const res = await fetch(url + path);
    assert.equal(res.status, 200, path);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff', path);
    assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin', path);
  }

  // 3. Body JSON không phải object ([1,2,3]) bị trả 400
  for (const path of ['/api/reading', '/api/chat', '/api/v1/chart']) {
    const res = await post(path, [1, 2, 3]);
    assert.equal(res.status, 400, path);
  }
  assert.equal(prompts.length, 0);

  // 4. Giới hạn tra cứu cache POST /api/reading: 240 lượt/giờ → lượt 241 trả 429 mà chỉ gọi AI đúng 1 lần
  assert.equal((await post('/api/reading', reading)).status, 200);
  assert.equal(prompts.length, 1);
  for (let i = 2; i <= 240; i++) {
    const r = await post('/api/reading', reading);
    assert.equal(r.status, 200, `lượt cache thứ ${i}`);
  }
  const limited = await post('/api/reading', reading);
  assert.equal(limited.status, 429);
  assert.equal(prompts.length, 1);
});

test('ẩn danh PII nâng cao: hideName không phân biệt hoa thường, điện thoại có ngoặc/khoảng trắng, CCCD, Họ và tên, giữ nguyên thuật ngữ Tử Vi', async () => {
  // Server-side anonymizeText
  const sample =
    'Họ và tên: Trần Minh Anh, điện thoại (090) 123-4567, CCCD: 079123456789. Hỏi về Thiên Cơ tại Phúc Đức năm Giáp Tý.';
  const redacted = anonymizeText(sample);
  assert.equal(
    redacted,
    'Họ và tên: [tên], điện thoại [số], CCCD: [số]. Hỏi về Thiên Cơ tại Phúc Đức năm Giáp Tý.',
  );
  // Thuật ngữ Tử Vi không bao giờ bị che kể cả đứng sau lời giới thiệu
  assert.equal(anonymizeText('Tên tôi là Thiên Cơ, xem cung Phúc Đức và năm Giáp Tý.'), 'Tên tôi là Thiên Cơ, xem cung Phúc Đức và năm Giáp Tý.');

  // Client-side hideName trong src/services/ai.ts (kiểm tra qua streamChat)
  const originalFetch = globalThis.fetch;
  const captured: unknown[] = [];
  globalThis.fetch = (async (_input: unknown, init?: RequestInit) => {
    captured.push(JSON.parse(String(init?.body ?? '{}')));
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode('{"t":"Đã trả lời."}\n{"done":true,"model":"test"}\n'));
        controller.close();
      },
    });
    return new Response(stream, { status: 200, headers: { 'Content-Type': 'application/x-ndjson' } });
  }) as typeof fetch;

  try {
    await streamChat(
      { name: 'Trần Minh Anh', dob: '1990-05-15', hour: 'thin', gender: 'Nam giới', viewYear: 2026 },
      [{ role: 'user', text: 'Em trần minh anh và TRẦN MINH ANH hỏi sao Thiên Cơ ở Phúc Đức năm Giáp Tý.' }],
      async () => null,
      () => {},
      new AbortController().signal,
    );
    const sent = captured[0] as { birth: Record<string, unknown>; messages: { text: string }[] };
    assert.equal('name' in sent.birth, false);
    assert.equal(sent.messages[0].text, 'Em [tên] và [tên] hỏi sao Thiên Cơ ở Phúc Đức năm Giáp Tý.');

    // Tên một chữ không làm hỏng tên sao như Thiên Cơ
    await streamChat(
      { name: 'Thiên', dob: '1990-05-15', hour: 'thin', gender: 'Nam giới', viewYear: 2026 },
      [{ role: 'user', text: 'Sao Thiên Cơ ở Phúc Đức năm Giáp Tý.' }],
      async () => null,
      () => {},
      new AbortController().signal,
    );
    const sentSingle = captured[1] as { messages: { text: string }[] };
    assert.equal(sentSingle.messages[0].text, 'Sao Thiên Cơ ở Phúc Đức năm Giáp Tý.');
  } finally {
    globalThis.fetch = originalFetch;
  }
});
