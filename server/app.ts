import express, { type NextFunction, type Request, type Response } from 'express';
import { ChartError, generateChart } from '../src/core/chart';
import type { ReadingKind } from '../src/core/readings';
import type { BirthInput, Chart } from '../src/core/types';
import { verifyIdToken, type EMULATOR, type KeyLoader } from './auth';
import type { Ai, StreamOptions } from './ai/gateway';
import { languageProblem, readingProblem } from './ai/quality';
import { AiError } from './ai/types';
import { anonymize } from './anonymize';
import { chatPrompt, type AiMessage, type AiPrompt } from './prompts';
import { isApp } from './queue/clients';
import { mcpEndpoint, mcpPaths } from './queue/mcp';
import { buildReading, type ReadingQueue } from './queue/queue';
import { RateLimiter } from './rateLimit';
import { cacheKey, memoryCache, type CachedReading, type ReadingCache } from './readingCache';

const HOUR = 3_600_000;
/** Trần cho cả chuỗi chuyển nhà cung cấp. */
const AI_TIMEOUT_MS = 170_000;
/** Số lần tra kho bài đã viết mỗi giờ cho một IP, để không ai quét cạn hạn mức đọc Firestore. */
const LOOKUPS_PER_HOUR = 240;
/** Trang chờ hỏi lại mỗi 15 giây; đủ cho vài thẻ cùng mở. */
const POLLS_PER_HOUR = 1500;
const MAX_QUESTION = 600;
const MAX_HISTORY = 12;
/** Giữ hội thoại vừa hạn mức 8.000 token mỗi phút của Groq. */
const MAX_HISTORY_CHARS = 7000;

export interface AppOptions {
  ai: Ai;
  cache?: ReadingCache;
  projectId: string;
  loadKeys: KeyLoader | typeof EMULATOR;
  /** Có hàng đợi thì bài luận do ứng dụng AI của chủ trang viết, không gọi thẳng API. */
  queue?: ReadingQueue;
  /** Email Google được vào trang quản lý. */
  operators?: string[];
  /** Bật kết nối MCP cho ứng dụng AI. */
  mcpSecret?: string;
  limits?: { guest: number; member: number; daily: number };
}

/** Lá số luôn được máy chủ dựng lại từ ngày giờ sinh; trình duyệt không gửi được dữ liệu sao tùy ý cho AI. */
function birthFrom(body: Record<string, unknown>): BirthInput {
  const birth = (body.birth ?? {}) as Record<string, unknown>;
  const text = (v: unknown) => (typeof v === 'string' ? v.slice(0, 40) : '');
  return {
    name: '',
    dob: text(birth.dob),
    hour: text(birth.hour) as BirthInput['hour'],
    gender: text(birth.gender) as BirthInput['gender'],
    viewYear: Number(body.viewYear),
  };
}
const chartFrom = (body: Record<string, unknown>): Chart => generateChart(birthFrom(body));

function chatMessages(value: unknown): AiMessage[] {
  if (!Array.isArray(value)) throw new AiError(400, 'Thiếu nội dung câu hỏi.');
  const messages = value.slice(-MAX_HISTORY).map((m): AiMessage => ({
    role: m?.role === 'model' ? 'model' : 'user',
    text: String(m?.text ?? '').trim().slice(0, 6000),
  })).filter((m) => m.text);
  const size = () => messages.reduce((n, m) => n + m.text.length, 0);
  while (messages.length > 1 && (messages[0].role !== 'user' || size() > MAX_HISTORY_CHARS)) messages.shift();
  const last = messages.at(-1);
  if (!last || last.role !== 'user') throw new AiError(400, 'Thiếu nội dung câu hỏi.');
  if (last.text.length > MAX_QUESTION) throw new AiError(400, `Câu hỏi dài tối đa ${MAX_QUESTION} ký tự.`);
  return messages;
}

export function createApp({ ai, cache = memoryCache(), projectId, loadKeys, queue, operators = [], mcpSecret, limits = { guest: 12, member: 60, daily: 2000 } }: AppOptions) {
  const app = express();
  const hourly = new RateLimiter(HOUR);
  const daily = new RateLimiter(24 * HOUR);
  const lookups = new RateLimiter(HOUR);
  const polls = new RateLimiter(HOUR);

  const mcpEndpoints = queue && mcpSecret ? mcpEndpoint(queue, mcpSecret) : async () => {};

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.get('/api/health', (_req, res) => { res.json({ status: 'ok', ai: ai.configured }); });

  // Bài nộp từ trang quản lý hoặc MCP dài hơn yêu cầu của khách.
  app.use(['/api/operator', '/mcp'], express.json({ limit: '256kb' }));
  app.use('/api', express.json({ limit: '64kb' }));

  const identify = async (req: Request) => {
    const token = /^Bearer (.+)$/.exec(req.get('authorization') ?? '')?.[1];
    return token ? verifyIdToken(token, projectId, loadKeys) : null;
  };

  async function enforceLimits(req: Request) {
    const uid = (await identify(req))?.uid;
    const wait = hourly.take(uid ? `u:${uid}` : `ip:${req.ip}`, uid ? limits.member : limits.guest);
    if (wait) {
      const minutes = Math.ceil(wait / 60);
      throw new AiError(429, `Bạn đã dùng hết lượt luận giải trong giờ này. Thử lại sau ${minutes} phút${uid ? '.' : ', hoặc đăng nhập để có thêm lượt.'}`);
    }
    if (daily.take('all', limits.daily)) throw new AiError(429, 'Dịch vụ luận giải đã đạt giới hạn trong ngày. Vui lòng quay lại sau.');
  }

  /**
   * Truyền từng phần dạng NDJSON: {"t": "..."} … rồi {"done": true, "model": "..."} hoặc {"error": "..."}.
   * {"reset": true} báo trình duyệt bỏ phần đã nhận vì một nhà cung cấp khác đang viết lại từ đầu.
   */
  async function stream(res: Response, prompt: AiPrompt, options: Omit<StreamOptions, 'signal'>, onComplete?: (reading: CachedReading) => Promise<void>) {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), AI_TIMEOUT_MS);
    res.on('close', () => abort.abort());
    let full = '';
    const send = (line: object) => {
      if (!res.headersSent) {
        res.status(200).set({ 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' });
      }
      res.write(`${JSON.stringify(line)}\n`);
    };
    try {
      let model = '';
      for await (const event of ai.stream(prompt, { ...options, signal: abort.signal })) {
        if ('model' in event) { model = event.model; continue; }
        full = 'reset' in event ? '' : full + event.t;
        send(event);
      }
      send({ done: true, model });
      await onComplete?.({ text: full, model });
      res.end();
    } catch (error) {
      if (res.destroyed) return;
      if (!res.headersSent) throw error;
      send({ error: error instanceof AiError ? error.message : 'Kết nối tới dịch vụ AI bị gián đoạn. Vui lòng thử lại.' });
      res.end();
    } finally {
      clearTimeout(timer);
    }
  }

  app.post('/api/reading', async (req, res, next) => {
    try {
      const birth = birthFrom(req.body);
      const request = { kind: String(req.body.kind) as ReadingKind, topic: String(req.body.topic ?? '') };
      const built = buildReading(birth, request);
      if (!built) throw new AiError(400, 'Chủ đề luận giải không hợp lệ.');
      const { chart, prompt } = built;
      const key = cacheKey(prompt);
      const cached = req.body.fresh === true || lookups.take(String(req.ip), LOOKUPS_PER_HOUR) ? null : await cache.get(key);
      if (cached) {
        res.set({ 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(`${JSON.stringify({ t: cached.text })}\n${JSON.stringify({ done: true, model: cached.model })}\n`);
        return;
      }
      await enforceLimits(req);
      if (queue) { res.status(202).set('Cache-Control', 'no-store').json({ job: await queue.enqueue(birth, request, req.body.fresh === true) }); return; }
      const check = (text: string) => readingProblem(chart, text);
      // Bài chưa đạt vẫn được giao khi không còn lựa chọn, nhưng không lưu cho người sau.
      await stream(res, prompt, { task: 'reading', check }, async (done) => { if (!check(done.text)) await cache.set(key, done); });
    } catch (error) { next(error); }
  });

  if (queue) {
    app.get('/api/reading/:id', async (req, res, next) => {
      try {
        if (polls.take(String(req.ip), POLLS_PER_HOUR)) throw new AiError(429, 'Bạn đang mở quá nhiều trang chờ.');
        if (!/^[0-9a-f]{64}$/.test(req.params.id)) throw new AiError(404, 'Không tìm thấy yêu cầu luận giải này.');
        res.set('Cache-Control', 'no-store').json({ job: await queue.status(req.params.id) });
      } catch (error) { next(error); }
    });

    app.use('/api/operator', async (req, res, next) => {
      try {
        const identity = await identify(req);
        if (!identity) throw new AiError(401, 'Hãy đăng nhập để vào trang quản lý.');
        if (!identity.email || !operators.includes(identity.email)) throw new AiError(403, 'Tài khoản này không có quyền quản lý.');
        res.set('Cache-Control', 'no-store');
        next();
      } catch (error) { next(error); }
    });
    app.get('/api/operator', async (_req, res, next) => {
      try {
        const [settings, jobs] = await Promise.all([queue.settings(), queue.list()]);
        res.json({ settings, ...jobs, mcp: mcpSecret ? mcpPaths(mcpSecret) : null, api: ai.configured });
      } catch (error) { next(error); }
    });
    app.put('/api/operator/settings', async (req, res, next) => {
      try { res.json({ settings: await queue.saveSettings(req.body) }); } catch (error) { next(error); }
    });
    app.post('/api/operator/jobs/:id/:action', async (req, res, next) => {
      try {
        const { id, action } = req.params;
        const { client, text } = req.body as { client?: unknown; text?: unknown };
        const app = () => { if (!isApp(client)) throw new AiError(400, 'Hãy chọn ứng dụng AI.'); return client; };
        if (action === 'claim') res.json(await queue.claim(id, app()));
        else if (action === 'submit') res.json({ status: (await queue.submit(id, app(), String(text ?? ''))).status });
        else if (action === 'approve') res.json({ status: (await queue.approve(id, typeof text === 'string' ? text : undefined)).status });
        else if (action === 'requeue') res.json({ status: (await queue.requeue(id, isApp(client) ? client : '')).status });
        else if (action === 'cancel') res.json({ status: (await queue.cancel(id)).status });
        else throw new AiError(404, 'Không tìm thấy.');
      } catch (error) { next(error); }
    });
    if (mcpSecret) app.all('/mcp/:client/:code', (req, res, next) => { mcpEndpoints(req, res).catch(next); });
  }

  app.post('/api/chat', async (req, res, next) => {
    try {
      const chart = chartFrom(req.body);
      const messages = chatMessages(req.body.messages);
      await enforceLimits(req);
      await stream(res, anonymize(chatPrompt(chart, messages)), { task: 'chat', check: languageProblem });
    } catch (error) { next(error); }
  });

  app.use(['/api', '/mcp'], (_req, res) => { res.status(404).json({ error: 'Không tìm thấy.' }); });

  app.use(['/api', '/mcp'], (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (res.headersSent) { res.end(); return; }
    if (error instanceof AiError) { res.status(error.status).json({ error: error.message }); return; }
    if (error instanceof ChartError) { res.status(400).json({ error: error.message }); return; }
    const status = (error as { status?: number }).status;
    if (status && status < 500) { res.status(status).json({ error: 'Yêu cầu không hợp lệ.' }); return; }
    console.error('[api]', error);
    res.status(500).json({ error: 'Máy chủ gặp lỗi. Vui lòng thử lại.' });
  });

  return app;
}
