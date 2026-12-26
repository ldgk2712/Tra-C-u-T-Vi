import { createHmac, timingSafeEqual } from 'node:crypto';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeStream } from 'node:stream/web';
import { McpServer, createMcpHandler } from '@modelcontextprotocol/server';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { AiError } from '../ai/types';
import { APPS, isApp, type AppId } from './clients';
import type { ReadingQueue } from './queue';

/**
 * Mỗi ứng dụng có một địa chỉ riêng chứa mã bí mật, vì ChatGPT và Claude bản cá nhân chỉ nhận
 * OAuth hoặc không đăng nhập. Đổi MCP_SECRET thì mọi địa chỉ cũ hết hiệu lực.
 */
const code = (secret: string, client: AppId) => createHmac('sha256', secret).update(`mcp:${client}`).digest('base64url');
export const mcpPath = (secret: string, client: AppId) => `/mcp/${client}/${code(secret, client)}`;
export const mcpPaths = (secret: string) => Object.fromEntries(APPS.map((c) => [c, mcpPath(secret, c)]));

function clientFrom(secret: string, client: string, given: string): AppId | null {
  if (!isApp(client)) return null;
  const want = Buffer.from(code(secret, client));
  const got = Buffer.from(given);
  return want.length === got.length && timingSafeEqual(want, got) ? client : null;
}

const say = (text: string, isError = false) => ({ content: [{ type: 'text' as const, text }], isError });
async function attempt(work: () => Promise<string>) {
  try { return say(await work()); } catch (error) {
    if (error instanceof AiError) return say(error.message, true);
    throw error;
  }
}

function buildServer(queue: ReadingQueue, client: AppId) {
  const server = new McpServer({ name: 'AstroTuVi', version: '1.0.0' });
  server.registerTool('next_request', {
    title: 'Lấy yêu cầu luận giải kế tiếp',
    description: 'Lấy yêu cầu luận giải Tử Vi kế tiếp trong hàng đợi AstroTuVi và đánh dấu là đang xử lý. Viết bài đúng theo hướng dẫn trả về, rồi nộp bằng submit_reading. Gọi lại khi chưa nộp sẽ nhận đúng yêu cầu cũ.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  }, () => attempt(async () => {
    const job = await queue.next(client);
    if (!job) return 'Hàng đợi không có yêu cầu nào dành cho ứng dụng này.';
    return `request_id: ${job.id.slice(0, 12)}\nTên bài: ${job.title}\n\nViết bài theo hướng dẫn dưới đây. Sau đó gọi submit_reading với request_id trên và toàn bộ bài viết dạng Markdown, giữ nguyên các căn cứ [[Tên sao|Tên cung]].\n\n${job.prompt}`;
  }));
  server.registerTool('submit_reading', {
    title: 'Nộp bài luận giải',
    description: 'Nộp bài cho một yêu cầu lấy từ next_request. Bài đạt kiểm tra được gửi cho khách trên AstroTuVi; bài có căn cứ đáng ngờ chờ chủ trang duyệt.',
    inputSchema: z.object({ request_id: z.string().describe('Mã lấy từ next_request'), text: z.string().describe('Toàn bộ bài luận, tiếng Việt, dạng Markdown') }),
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
  }, ({ request_id, text }) => attempt(async () => {
    const job = await queue.submit(request_id.trim().toLowerCase(), client, text);
    return job.status === 'done' ? 'Đã gửi bài cho khách.' : `Đã nhận bài, đang chờ chủ trang duyệt${job.note ? ` (${job.note})` : ''}.`;
  }));
  server.registerTool('queue_status', {
    title: 'Xem hàng đợi',
    description: 'Đếm số yêu cầu đang chờ, đang xử lý và chờ duyệt.',
    inputSchema: z.object({}),
    annotations: { readOnlyHint: true, openWorldHint: false },
  }, () => attempt(async () => {
    const { open } = await queue.list();
    const count = (status: string) => open.filter((j) => j.status === status).length;
    return `Đang chờ: ${count('queued')}. Đang xử lý: ${count('processing')}. Chờ duyệt: ${count('review')}.`;
  }));
  return server;
}

export function mcpEndpoint(queue: ReadingQueue, secret: string) {
  const handlers = Object.fromEntries(APPS.map((client) => [client, createMcpHandler(() => buildServer(queue, client))]));
  return async (req: Request, res: Response) => {
    const client = clientFrom(secret, String(req.params.client), String(req.params.code));
    if (!client) { res.status(404).json({ error: 'Không tìm thấy.' }); return; }
    const abort = new AbortController();
    res.on('close', () => abort.abort());
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) if (typeof value === 'string' && name !== 'content-length') headers.set(name, value);
    const response = await handlers[client].fetch(new Request(`${req.protocol}://${req.get('host')}/mcp`, {
      method: req.method, headers, signal: abort.signal, ...(req.method === 'POST' && { body: JSON.stringify(req.body) }),
    }));
    res.status(response.status);
    response.headers.forEach((value, name) => res.setHeader(name, value));
    res.setHeader('Cache-Control', 'no-store');
    if (!response.body) { res.end(); return; }
    Readable.fromWeb(response.body as unknown as NodeStream).on('error', () => res.destroy()).pipe(res);
  };
}
