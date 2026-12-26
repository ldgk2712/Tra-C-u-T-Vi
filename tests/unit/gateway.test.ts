import assert from 'node:assert/strict';
import { createServer, type IncomingHttpHeaders } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';
import { paidRisk, readConfig } from '../../server/ai/config';
import { AiGateway, withoutThinking, type AiEvent } from '../../server/ai/gateway';
import { languageProblem, readingProblem } from '../../server/ai/quality';
import { AiError, ProviderError, routeId, type AiTask, type Provider, type Route } from '../../server/ai/types';
import { anonymizeText } from '../../server/anonymize';
import type { AiPrompt } from '../../server/prompts';
import { cacheKey, layeredCache, memoryCache } from '../../server/readingCache';
import { generateChart } from '../../src/core/chart';
import { SAMPLE, toBirth } from '../../src/services/profiles';

const prompt: AiPrompt = { system: 'Hệ thống', messages: [{ role: 'user', text: 'Hỏi' }] };
const GOOD = 'Cung Mệnh có Thiên Cơ, thường được hiểu là người hay suy nghĩ và thích tìm hiểu mọi việc.';

/** Tuyến giả: mỗi lần gọi chạy một kịch bản. */
function route(name: string, script: () => AsyncIterable<string>, provider = name): Route & { calls: number } {
  const r = { model: name, label: name, calls: 0, provider: { id: provider, stream: () => { r.calls++; return script(); } } as unknown as Provider };
  return r;
}
const good = async function* () { yield GOOD.slice(0, 20); yield GOOD.slice(20); };
const fails = (error: Error, first = '') => async function* () { if (first) yield first; throw error; };

function gatewayOf(routes: Route[], options = {}) {
  let time = 0;
  const gateway = new AiGateway({ reading: routes, chat: routes }, { log: () => {}, now: () => time, ...options });
  const run = async (task: AiTask = 'reading') => {
    const events: AiEvent[] = [];
    for await (const e of gateway.stream(prompt, { task, signal: new AbortController().signal, check: languageProblem })) events.push(e);
    let text = '';
    for (const e of events) { if ('t' in e) text += e.t; if ('reset' in e) text = ''; }
    return { events, text, model: (events.at(-1) as { model: string }).model };
  };
  return { run, pass: (ms: number) => { time += ms; } };
}

for (const [name, error] of [
  ['hết quota', new ProviderError('quota', '429')], ['dịch vụ lỗi', new ProviderError('unavailable', '503')],
  ['khóa sai', new ProviderError('config', '401', 'provider')], ['lỗi bất ngờ', new TypeError('hỏng')],
] as const) {
  test(`${name}: tự chuyển sang nhà cung cấp kế tiếp`, async () => {
    const { run } = gatewayOf([route('a', fails(error)), route('b', good)]);
    assert.deepEqual({ ...(await run()), events: null }, { text: GOOD, model: 'b', events: null });
  });
}

test('lỗi giữa chừng: bỏ phần dở rồi viết lại từ đầu bằng nhà cung cấp khác', async () => {
  const { run } = gatewayOf([route('a', fails(new ProviderError('unavailable', 'x'), 'Phần dở')), route('b', good)]);
  const { events, text } = await run();
  assert.deepEqual(events.slice(0, 2), [{ t: 'Phần dở' }, { reset: true }]);
  assert.equal(text, GOOD);
});

test('treo hoặc suy nghĩ quá lâu thì hết giờ và chuyển', async () => {
  let aborted = false;
  const hang: Route = { model: 'a', label: 'a', provider: { id: 'groq', async *stream({ signal }) { signal.addEventListener('abort', () => { aborted = true; }); await new Promise(() => {}); yield ''; } } };
  assert.equal((await gatewayOf([hang, route('b', good)], { idleMs: 20 }).run()).model, 'b');
  assert.ok(aborted);
  const thinking = route('a', async function* () { for (;;) { await new Promise((r) => setTimeout(r, 2)); yield ''; } });
  assert.equal((await gatewayOf([thinking, route('b', good)], { idleMs: 500, firstTextMs: 20, now: Date.now }).run()).model, 'b');
});

test('nơi vừa lỗi được nghỉ đúng thời gian dịch vụ yêu cầu, rồi được dùng lại', async () => {
  let broken = true;
  const a = route('a', () => (broken ? fails(new ProviderError('quota', '429', 'route', 5000))() : good()));
  const { run, pass } = gatewayOf([a, route('b', good)]);
  await run(); await run();
  assert.equal(a.calls, 1);
  broken = false; pass(5001);
  assert.equal((await run()).model, 'a');
});

test('hết lượt của cả tài khoản thì mọi model cùng nhà đều nghỉ', async () => {
  const quota = fails(new ProviderError('quota', 'free-models-per-day', 'provider', 60_000));
  const [a1, a2] = [route('a1', quota, 'openrouter'), route('a2', good, 'openrouter')];
  const { run } = gatewayOf([a1, a2, route('b', good)]);
  assert.equal((await run()).model, 'b');
  assert.equal(a2.calls, 0);
});

test('văn bản hỏng bị loại; bài chỉ bị cắt được giữ làm phương án cuối', async () => {
  const chinese = route('a', async function* () { yield `${GOOD} 命宮在丑宮天機`; });
  assert.equal((await gatewayOf([chinese, route('b', good)]).run()).model, 'b');
  const cut = route('a', fails(new ProviderError('truncated', 'length'), GOOD));
  assert.equal((await gatewayOf([cut, route('b', good)]).run()).model, 'b');
  const only = await gatewayOf([cut, route('b', fails(new ProviderError('quota', 'x')))]).run();
  assert.deepEqual([only.text, only.model], [GOOD, 'a']);
});

test('tất cả đều hỏng thì báo lỗi rõ, không bịa nội dung', async () => {
  const { run } = gatewayOf([route('a', fails(new ProviderError('quota', 'x', 'route', 120_000))), route('b', fails(new ProviderError('unavailable', 'x', 'route', 600_000)))]);
  await assert.rejects(run(), (e: AiError) => e.status === 503 && /sau khoảng 2 phút.*vẫn dùng bình thường/.test(e.message));
  await assert.rejects(gatewayOf([]).run(), (e: AiError) => e.status === 503 && /chưa được bật/.test(e.message));
});

test('người dùng dừng thì không gọi thêm nơi nào', async () => {
  const b = route('b', good);
  const stop = new AbortController();
  const gateway = new AiGateway({ reading: [route('a', async function* () { yield 'x'; stop.abort(); throw new Error('aborted'); }), b], chat: [] }, { log: () => {} });
  await assert.rejects(async () => { for await (const _ of gateway.stream(prompt, { task: 'reading', signal: stop.signal })); });
  assert.equal(b.calls, 0);
});

test('phần <think> bị bỏ kể cả khi thẻ bị cắt đôi', async () => {
  const pieces = async function* () { yield 'A<th'; yield 'ink>bí mật</'; yield 'think>B <'; yield 'b'; };
  let out = '';
  for await (const t of withoutThinking(pieces())) out += t;
  assert.equal(out, 'AB <b');
});

// ----- Không bao giờ dùng model trả phí -----

test('chỉ nhận model chắc chắn miễn phí', () => {
  const env = { AI_FREE_ACCOUNTS: 'gemini,groq', AI_EXTRA_FREE_MODELS: 'groq:moi/model' };
  for (const [p, m] of [['openrouter', 'google/gemma-4-31b-it:free'], ['openrouter', 'openrouter/free'], ['gemini', 'gemini-3.8-flash'], ['groq', 'qwen/qwen3.8-27b'], ['groq', 'moi/model'], ['ollama', 'qwen3.8:27b']] as const) assert.equal(paidRisk(p, m, env), null, m);
  for (const [p, m] of [['openrouter', 'google/gemma-4-31b-it'], ['openrouter', 'openrouter/auto'], ['openrouter', 'x/y:free:nitro'], ['gemini', 'gemini-3.1-pro-preview'], ['groq', 'moi/khac'], ['ollama', 'gpt-oss:120b-cloud']] as const) assert.ok(paidRisk(p, m, env), m);
  // Khóa Gemini hoặc Groq có thể thuộc tài khoản bật thanh toán, nên phải được xác nhận.
  assert.ok(paidRisk('gemini', 'gemini-3.8-flash', {}));
});

test('cấu hình: đổi thứ tự bằng biến môi trường, tuyến trả phí bị loại kèm cảnh báo', () => {
  const env = { GEMINI_API_KEY: 'k', GROQ_API_KEY: 'k', OPENROUTER_API_KEY: 'k', OLLAMA_BASE_URL: 'http://x', OLLAMA_MODEL: 'qwen3.8:27b', AI_FREE_ACCOUNTS: 'gemini,groq' };
  const names = (r: Route[]) => r.map(routeId);
  const all = readConfig(env);
  assert.equal(names(all.routes.reading)[0], 'gemini:gemini-3-flash-preview');
  assert.equal(names(all.routes.chat)[0], 'groq:qwen/qwen3.8-27b');
  assert.ok(names(all.routes.reading).includes('ollama:qwen3.8:27b'));
  assert.deepEqual(all.warnings, []);
  assert.ok(!readConfig({ ...env, AI_CHAT_PRIVATE_ONLY: '1' }).routes.chat.some((r) => r.provider.id === 'gemini'));
  const custom = readConfig({ ...env, AI_ROUTES: 'groq:openai/gpt-oss-120b, openrouter:openai/gpt-6, sai:x' });
  assert.deepEqual(names(custom.routes.reading), ['groq:openai/gpt-oss-120b']);
  assert.equal(custom.warnings.length, 2);
  assert.deepEqual(readConfig({}).routes, { reading: [], chat: [] });
});

// ----- Giao thức thật của từng dịch vụ, qua máy chủ HTTP cục bộ -----

const closers: (() => void)[] = [];
after(() => closers.forEach((c) => c()));
async function fake(reply: (body: any, n: number) => { status?: number; headers?: Record<string, string>; body: string }) {
  const seen: { url: string; headers: IncomingHttpHeaders; body: any }[] = [];
  const server = createServer(async (req, res) => {
    let raw = '';
    for await (const c of req) raw += c;
    const body = JSON.parse(raw);
    seen.push({ url: req.url!, headers: req.headers, body });
    const r = reply(body, seen.length);
    res.writeHead(r.status ?? 200, r.headers);
    // Cắt giữa ký tự nhiều byte để thử việc ghép lại.
    const bytes = Buffer.from(r.body);
    res.write(bytes.subarray(0, 61)); setTimeout(() => res.end(bytes.subarray(61)), 5);
  }).listen(0, '127.0.0.1');
  closers.push(() => server.close());
  await new Promise((r) => server.once('listening', r));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, seen };
}
const sse = (...chunks: object[]) => `: OPENROUTER PROCESSING\n\n${chunks.map((c) => `data: ${JSON.stringify(c)}\n\n`).join('')}data: [DONE]\n\n`;
const delta = (content: string, finish_reason: string | null = null) => ({ choices: [{ delta: { content }, finish_reason }] });
const serve = async (env: NodeJS.ProcessEnv, task: AiTask = 'reading') => gatewayOf(readConfig({ AI_FREE_ACCOUNTS: 'gemini,groq', ...env }).routes[task]).run(task);

test('Groq hết lượt, OpenRouter tiếp nhận với giá trần bằng 0', async () => {
  const groq = await fake(() => ({ status: 429, headers: { 'retry-after': '7' }, body: '{"error":{"message":"Rate limit reached for model in organization, tokens per minute"}}' }));
  const router = await fake(() => ({ body: sse(delta(GOOD), delta('', 'stop'), { choices: [], usage: { cost: 0 } }) }));
  const out = await serve({ GROQ_API_KEY: 'gk', GROQ_BASE_URL: groq.url, OPENROUTER_API_KEY: 'ok', OPENROUTER_BASE_URL: router.url }, 'chat');
  assert.equal(out.text, GOOD);
  assert.equal(groq.seen[0].headers.authorization, 'Bearer gk');
  assert.deepEqual(groq.seen[0].body.messages, [{ role: 'system', content: 'Hệ thống' }, { role: 'user', content: 'Hỏi' }]);
  assert.equal(groq.seen[0].body.reasoning_effort, 'none');
  assert.match(router.seen[0].body.model, /:free$/);
  assert.deepEqual(router.seen[0].body.provider, { max_price: { prompt: 0, completion: 0, request: 0 }, data_collection: 'deny' });
});

test('OpenRouter báo có phí thì bị ngừng dùng', async () => {
  const router = await fake(() => ({ body: sse(delta(GOOD), { choices: [], usage: { cost: 0.01 } }) }));
  const ollama = await fake((b) => ({ body: `${JSON.stringify({ message: { content: GOOD } })}\n${JSON.stringify({ done: true, done_reason: 'stop', model: b.model })}\n` }));
  const { run } = gatewayOf(readConfig({ OPENROUTER_API_KEY: 'k', OPENROUTER_BASE_URL: router.url, OLLAMA_BASE_URL: ollama.url, OLLAMA_MODEL: 'qwen3.8:27b' }).routes.reading);
  assert.equal((await run()).model, 'qwen3.8:27b');
  await run();
  assert.equal(router.seen.length, 1);
  assert.equal(ollama.seen[0].url, '/api/chat');
  assert.ok(ollama.seen[0].body.options.num_ctx >= 16_000);
});

test('lỗi nằm trong luồng của OpenRouter cũng được nhận ra', async () => {
  const router = await fake(() => ({ body: sse(delta('Dở'), { error: { code: 502, message: 'Provider disconnected' }, choices: [{ delta: {}, finish_reason: 'error' }] }) }));
  await assert.rejects(serve({ OPENROUTER_API_KEY: 'k', OPENROUTER_BASE_URL: router.url }), (e: AiError) => e.status === 503);
});

test('Gemini: đọc luồng và thời gian chờ khi hết lượt', async () => {
  const gemini = await fake((_, n) => (n === 1
    ? { status: 429, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ error: { code: 429, message: 'Quota exceeded', status: 'RESOURCE_EXHAUSTED', details: [{ retryDelay: '34s' }] } }) }
    : { headers: { 'content-type': 'text/event-stream' }, body: `data: ${JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: GOOD }] }, finishReason: 'STOP' }] })}\r\n\r\n` }));
  const out = await serve({ GEMINI_API_KEY: 'k', GEMINI_BASE_URL: gemini.url });
  assert.deepEqual([out.text, out.model], [GOOD, 'gemini-3.6-flash']);
  assert.match(gemini.seen[0].url, /gemini-3-flash-preview:streamGenerateContent/);
});

test('proxy cá nhân: hợp lệ khi đủ biến, cảnh báo khi thiếu khóa hoặc model', () => {
  assert.equal(paidRisk('proxy', 'gemini-2.5-pro', {}), null);
  const env = {
    AI_PROXY_BASE_URL: 'https://proxy.example.com',
    AI_PROXY_API_KEY: 'pk',
    AI_PROXY_MODEL: 'gemini-2.5-pro,gemini-2.5-flash',
    GEMINI_API_KEY: 'gk',
    GROQ_API_KEY: 'qk',
    AI_FREE_ACCOUNTS: 'gemini,groq',
  };
  const cfg = readConfig(env);
  assert.deepEqual(cfg.warnings, []);
  assert.deepEqual(cfg.routes.reading.slice(0, 3).map(routeId), ['proxy:gemini-2.5-pro', 'proxy:gemini-2.5-flash', 'gemini:gemini-3-flash-preview']);
  assert.deepEqual(cfg.routes.chat.slice(0, 3).map(routeId), ['proxy:gemini-2.5-pro', 'proxy:gemini-2.5-flash', 'groq:qwen/qwen3.8-27b']);

  const noKey = readConfig({ AI_PROXY_BASE_URL: 'https://proxy.example.com', AI_PROXY_MODEL: 'gemini-2.5-pro' });
  assert.equal(noKey.routes.reading.length, 0);
  assert.ok(noKey.warnings.some((w) => w.includes('AI_PROXY_API_KEY')));

  const noModel = readConfig({ AI_PROXY_BASE_URL: 'https://proxy.example.com', AI_PROXY_API_KEY: 'pk' });
  assert.equal(noModel.routes.reading.length, 0);
  assert.ok(noModel.warnings.some((w) => w.includes('AI_PROXY_MODEL')));
});

test('proxy cá nhân: chuẩn hóa URL khi online và tự chuyển Gemini khi tunnel 530', async () => {
  const proxyOk = await fake(() => ({ body: sse(delta(GOOD), delta('', 'stop')) }));
  const online = await serve({
    AI_PROXY_BASE_URL: proxyOk.url,
    AI_PROXY_API_KEY: 'proxy-secret',
    AI_PROXY_MODEL: 'gemini-2.5-pro',
  });
  assert.deepEqual([online.text, online.model], [GOOD, 'gemini-2.5-pro']);
  assert.equal(proxyOk.seen[0].url, '/v1/chat/completions');
  assert.equal(proxyOk.seen[0].headers.authorization, 'Bearer proxy-secret');

  const proxyDown = await fake(() => ({ status: 530, headers: { 'content-type': 'text/plain' }, body: 'Cloudflare Tunnel offline' }));
  const gemini = await fake(() => ({
    headers: { 'content-type': 'text/event-stream' },
    body: `data: ${JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: GOOD }] }, finishReason: 'STOP' }] })}\r\n\r\n`,
  }));
  const fallback = await serve({
    AI_PROXY_BASE_URL: `${proxyDown.url}/`,
    AI_PROXY_API_KEY: 'proxy-secret',
    AI_PROXY_MODEL: 'gemini-2.5-pro,gemini-2.5-flash',
    GEMINI_API_KEY: 'gk',
    GEMINI_BASE_URL: gemini.url,
  });
  assert.deepEqual([fallback.text, fallback.model], [GOOD, 'gemini-3-flash-preview']);
  // Lỗi tunnel đánh dấu cả nhà cung cấp proxy nghỉ ngay, không thử thêm model proxy thứ hai.
  assert.equal(proxyDown.seen.length, 1);
});

// ----- Chất lượng, ẩn danh, cache -----

test('nhận ra văn bản không dùng được và bài dẫn sai nhiều', () => {
  const chart = generateChart(toBirth(SAMPLE, 2026));
  assert.equal(languageProblem(GOOD), null);
  assert.equal(languageProblem('The palace of life contains a star which is often read as curiosity.')?.severity, 'hard');
  assert.equal(languageProblem('')?.severity, 'hard');
  assert.equal(readingProblem(chart, `${GOOD} [[Thiên Cơ|Mệnh]]`), null);
  assert.equal(readingProblem(chart, GOOD)?.severity, 'soft');
  assert.equal(readingProblem(chart, `${GOOD} [[Thiên Cơ|Mệnh]] [[A|Mệnh]] [[B|Mệnh]]`)?.severity, 'soft');
});

test('che thông tin cá nhân mà không chạm vào tên sao, cung và năm xem', () => {
  assert.equal(anonymizeText('Gọi +84 912.345.678 hoặc 001203004567, ngày 15 tháng 5 năm 1990, 1990-05-15'), 'Gọi [số] hoặc [số], [ngày], [ngày]');
  assert.equal(anonymizeText('Tên chồng tôi là Lê Bình, xem giúp'), 'Tên chồng tôi là [tên], xem giúp');
  for (const text of ['Sao Thiên Cơ ở cung Mệnh năm 2026 và 2027 thế nào?', 'Đại Vận 2025–2034, 36–45 tuổi có thuận không?', 'Tôi sinh giờ Thìn, cung Phúc Đức ra sao?']) assert.equal(anonymizeText(text), text);
});

test('cache: cùng dữ kiện cùng khóa, kho chung hỏng không làm hỏng việc đọc', async () => {
  assert.equal(cacheKey(prompt), cacheKey(structuredClone(prompt)));
  assert.notEqual(cacheKey(prompt), cacheKey({ ...prompt, system: 'khác' }));
  const value = { text: 'a', model: 'm' };
  const down = { get: async () => { throw new Error('x'); }, set: async () => { throw new Error('x'); } };
  const cache = layeredCache(memoryCache(), down, () => {});
  assert.equal(await cache.get('k'), null);
  await cache.set('k', value);
  assert.deepEqual(await cache.get('k'), value);
  const shared = memoryCache();
  await shared.set('z', value);
  assert.deepEqual(await layeredCache(memoryCache(), shared).get('z'), value);
});
