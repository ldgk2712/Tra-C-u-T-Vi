import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import type { Ai, AiEvent } from '../../server/ai/gateway';
import { AiError } from '../../server/ai/types';
import { createApp } from '../../server/app';
import { memoryDocuments } from '../../server/firestore';
import { clientOrder, parseSettings } from '../../server/queue/clients';
import { mcpPath } from '../../server/queue/mcp';
import { ReadingQueue, type Job } from '../../server/queue/queue';
import { memoryCache } from '../../server/readingCache';
import type { BirthInput } from '../../src/core/types';

const MINUTE = 60_000;
const birth: BirthInput = { name: '', dob: '1990-05-15', hour: 'thin', gender: 'Nam giới', viewYear: 2026 };
const HOLISTIC = { kind: 'holistic', topic: '' } as const;
const GOOD = 'Cung Mệnh có Thiên Cơ, thường được hiểu là người hay suy nghĩ và thích tìm hiểu [[Thiên Cơ|Mệnh]].';
const DOUBTFUL = `${GOOD} [[Tử Vi|Mệnh]] [[Thái Dương|Mệnh]]`;

function setup(answer: () => AsyncGenerator<AiEvent> = async function* () { yield { t: GOOD }; yield { model: 'gemini-thử' }; }) {
  let time = Date.now();
  const calls: string[] = [];
  const ai: Ai = { configured: true, stream: () => { calls.push('api'); return answer(); } };
  const jobs = memoryDocuments<Job>();
  const cache = memoryCache();
  const queue = new ReadingQueue({ jobs, settings: memoryDocuments(), cache, ai, now: () => time, log: () => {} });
  return { queue, jobs, cache, ai, calls, pass: (minutes: number) => { time += minutes * MINUTE; } };
}
const status = (code: number) => (e: unknown) => e instanceof AiError && e.status === code;

test('một yêu cầu đi từ hàng đợi tới khách, và không còn giữ ngày sinh', async () => {
  const { queue, jobs, cache, calls } = setup();
  const first = await queue.enqueue(birth, HOLISTIC, false);
  assert.equal(first.status, 'queued');
  assert.equal((await queue.enqueue(birth, HOLISTIC, false)).id, first.id, 'cùng lá số thì dùng chung yêu cầu');
  assert.equal((await queue.list()).open.length, 1);

  const job = (await queue.next('claude'))!;
  assert.equal(job.id, first.id);
  assert.match(job.prompt, /LÁ SỐ[\s\S]*Thiên Cơ[\s\S]*Viết tổng luận/);
  assert.doesNotMatch(job.prompt, /1990-05-15|15\/0?5\/1990/);
  assert.equal((await queue.next('claude'))!.id, first.id, 'gọi lại thì nhận đúng yêu cầu cũ');
  assert.equal((await queue.status(first.id)).status, 'processing');

  assert.equal((await queue.submit(first.id.slice(0, 12), 'claude', `\`\`\`markdown\n${GOOD}\n\`\`\``)).status, 'done');
  assert.deepEqual(await queue.status(first.id), { id: first.id, status: 'done', client: 'Claude', ahead: 0, text: GOOD, model: 'Claude' });
  assert.deepEqual(await cache.get(first.id), { text: GOOD, model: 'Claude' });
  const { dob, hour, gender } = (await jobs.get(first.id))!.data;
  assert.deepEqual([dob, hour, gender], ['', '', '']);
  assert.deepEqual(calls, [], 'không gọi API nào');
  await assert.rejects(queue.submit(first.id, 'claude', GOOD), status(409));
  assert.equal((await queue.enqueue(birth, HOLISTIC, false)).status, 'done');
  assert.equal((await queue.enqueue(birth, HOLISTIC, true)).status, 'queued', 'tạo lại thì vào hàng đợi mới');
});

test('quá giờ thì mở cho client kế tiếp, rồi mới tới API nếu được bật', async () => {
  assert.deepEqual(clientOrder(parseSettings({ primary: 'gemini', apiFallback: true }), 'chatgpt'), ['chatgpt', 'gemini', 'claude', 'api']);
  const { queue, calls, pass } = setup();
  await queue.saveSettings({ primary: 'chatgpt', escalateMinutes: 10, apiFallback: true });
  const { id } = await queue.enqueue(birth, HOLISTIC, false);
  assert.equal(await queue.next('claude'), null);
  pass(11);
  assert.equal((await queue.next('claude'))!.id, id);
  assert.equal(await queue.next('chatgpt'), null, 'đang có người viết');
  pass(21);
  assert.equal((await queue.status(id)).status, 'done', 'Claude bỏ dở, cả ba đều quá giờ nên API viết');
  assert.deepEqual(calls, ['api']);
});

test('API dự phòng tắt theo mặc định; khi hỏng thì yêu cầu trở lại hàng đợi', async () => {
  const off = setup();
  const waiting = await off.queue.enqueue(birth, HOLISTIC, false);
  off.pass(600);
  assert.equal((await off.queue.status(waiting.id)).status, 'queued');
  assert.deepEqual(off.calls, []);

  const broken = setup(async function* () { throw new AiError(503, 'hết lượt'); });
  await broken.queue.saveSettings({ escalateMinutes: 1, apiFallback: true });
  const { id } = await broken.queue.enqueue(birth, HOLISTIC, false);
  broken.pass(10);
  assert.equal((await broken.queue.status(id)).status, 'queued');
  await broken.queue.status(id);
  assert.equal(broken.calls.length, 1, 'nghỉ trước khi thử lại');
  assert.equal((await broken.queue.next('claude'))!.id, id);
});

test('bài hỏng bị trả lại, bài đáng ngờ chờ duyệt, chủ trang sửa rồi duyệt', async () => {
  const { queue, cache } = setup();
  const { id } = await queue.enqueue(birth, HOLISTIC, false);
  await queue.claim(id, 'gemini');
  await assert.rejects(queue.submit(id, 'gemini', 'Here is your reading, it is written only in English for you.'), status(422));
  await assert.rejects(queue.approve(id), status(409));
  assert.equal((await queue.submit(id, 'gemini', DOUBTFUL)).status, 'review');
  const view = await queue.status(id);
  assert.equal(view.status, 'review');
  assert.equal(view.text, undefined, 'khách chưa thấy bài chưa duyệt');
  assert.equal((await queue.list()).open[0].text, DOUBTFUL);

  await queue.requeue(id, 'chatgpt');
  assert.equal(await queue.next('claude'), null);
  assert.equal((await queue.next('chatgpt'))!.id, id);
  await queue.submit(id, 'chatgpt', DOUBTFUL);
  await queue.approve(id, DOUBTFUL);
  assert.equal((await queue.status(id)).text, DOUBTFUL);
  assert.equal(await cache.get(id), null, 'bài còn căn cứ sai không vào kho chung');
});

test('có thể bắt duyệt mọi bài, và hủy yêu cầu', async () => {
  const { queue } = setup();
  await queue.saveSettings({ reviewAll: true });
  const { id } = await queue.enqueue(birth, HOLISTIC, false);
  assert.equal((await queue.submit(id, 'claude', GOOD)).status, 'review');
  await queue.cancel(id);
  assert.deepEqual([(await queue.status(id)).status, (await queue.next('claude'))], ['failed', null]);
  assert.equal((await queue.enqueue(birth, HOLISTIC, false)).status, 'queued');
});

const servers: (() => void)[] = [];
after(() => servers.forEach((close) => close()));
const SECRET = 'bi-mat-thu-nghiem-dai-hon-32-ky-tu';

async function serve() {
  const kit = setup();
  const server = createApp({ ai: kit.ai, cache: kit.cache, queue: kit.queue, operators: ['chu@example.com'], mcpSecret: SECRET, projectId: 'demo', loadKeys: 'emulator' }).listen(0);
  servers.push(() => server.close());
  await new Promise((resolve) => server.once('listening', resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { ...kit, url };
}
const token = (email: string, verified = true) => {
  const now = Math.floor(Date.now() / 1000);
  const part = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `Bearer ${part({ alg: 'none' })}.${part({ aud: 'demo', iss: 'https://securetoken.google.com/demo', sub: 'u', iat: now, exp: now + 600, email, email_verified: verified })}.`;
};

test('client MCP chính thức lấy, nộp bài; khách nhận bài qua API', async () => {
  const { url } = await serve();
  const posted = await fetch(`${url}/api/reading`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ birth, viewYear: 2026, ...HOLISTIC }) });
  assert.equal(posted.status, 202);
  const { job } = await posted.json() as { job: { id: string } };

  const client = new Client({ name: 'thu', version: '1' });
  await client.connect(new StreamableHTTPClientTransport(new URL(url + mcpPath(SECRET, 'claude'))));
  assert.deepEqual((await client.listTools()).tools.map((t) => t.name).sort(), ['next_request', 'queue_status', 'submit_reading']);
  const call = async (name: string, args = {}) => {
    const result = await client.callTool({ name, arguments: args });
    return { error: result.isError === true, text: (result.content as { text: string }[])[0].text };
  };
  const request = await call('next_request');
  const request_id = /request_id: (\w+)/.exec(request.text)![1];
  assert.equal(request_id, job.id.slice(0, 12));
  assert.match((await call('queue_status')).text, /Đang xử lý: 1/);
  assert.deepEqual(await call('submit_reading', { request_id, text: 'ngắn' }), { error: true, text: 'Bài chưa dùng được: quá ngắn hoặc rỗng.' });
  assert.equal((await call('submit_reading', { request_id, text: GOOD })).text, 'Đã gửi bài cho khách.');
  assert.match((await call('next_request')).text, /không có yêu cầu/);
  await client.close();

  const view = await (await fetch(`${url}/api/reading/${job.id}`)).json() as { job: { text: string } };
  assert.equal(view.job.text, GOOD);
});

test('địa chỉ MCP sai mã và trang quản lý với người lạ đều bị chặn', async () => {
  const { url } = await serve();
  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' });
  const good = mcpPath(SECRET, 'claude');
  for (const path of ['/mcp/claude/sai', good.replace('claude', 'chatgpt'), good.replace('claude', 'api'), '/mcp/toString/x']) {
    assert.equal((await fetch(url + path, { method: 'POST', body, headers: { 'Content-Type': 'application/json' } })).status, 404, path);
  }
  const visit = async (authorization?: string) => (await fetch(`${url}/api/operator`, { headers: authorization ? { authorization } : {} })).status;
  assert.deepEqual([await visit(), await visit(token('la@example.com')), await visit(token('chu@example.com', false)), await visit(token('Chu@example.com'))], [401, 403, 403, 200]);
  const act = await fetch(`${url}/api/operator/jobs/${'a'.repeat(64)}/claim`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"client":"claude"}' });
  assert.equal(act.status, 401);
});
