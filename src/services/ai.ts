import type { ReadingRequest } from '../core/readings';
import type { BirthInput } from '../core/types';

export interface ChatMessage { role: 'user' | 'model'; text: string }

type Token = () => Promise<string | null>;

/** Yêu cầu luận giải đang nằm trong hàng đợi của trang. */
export interface ReadingJob { id: string; status: 'queued' | 'processing' | 'review' | 'done' | 'failed'; ahead: number; client: string; text?: string; model?: string; note?: string }
type Result = { text: string; model: string };

async function failure(response: Response): Promise<Error> {
  const data = await response.json().catch(() => null);
  return new Error(data?.error ?? 'Máy chủ gặp lỗi. Vui lòng thử lại.');
}

async function stream(path: string, body: object, token: Token, onText: (full: string) => void, signal: AbortSignal): Promise<Result | { job: ReadingJob }> {
  const idToken = await token();
  let response: Response;
  try {
    response = await fetch(path, {
      method: 'POST', signal, body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', ...(idToken ? { Authorization: `Bearer ${idToken}` } : {}) },
    });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error('Không kết nối được máy chủ. Hãy kiểm tra mạng rồi thử lại.');
  }
  if (!response.ok || !response.body) throw await failure(response);
  if (response.status === 202) return await response.json() as { job: ReadingJob };

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let full = '';
  let buffer = '';
  let model: string | null = null;
  for (;;) {
    const part = await reader.read();
    if (part.done) break;
    buffer += part.value;
    const lines = buffer.split('\n');
    buffer = lines.pop()!;
    for (const line of lines) {
      if (!line) continue;
      const event = JSON.parse(line) as { t?: string; reset?: true; done?: true; model?: string; error?: string };
      if (event.error) throw new Error(event.error);
      if (event.done) model = event.model ?? '';
      if (event.reset) { full = ''; onText(full); }
      if (event.t) { full += event.t; onText(full); }
    }
  }
  if (model === null) throw new Error('Kết nối bị ngắt giữa chừng. Vui lòng thử lại.');
  return { text: full, model };
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Họ tên đầy đủ của hồ sơ không rời trình duyệt. Tên một chữ thì bỏ qua vì dễ trùng tên sao, cung. */
const hideName = (text: string, name: string) => {
  const trimmed = name.trim();
  return /\S\s+\S/.test(trimmed) ? text.replace(new RegExp(escapeRegex(trimmed), 'giu'), '[tên]') : text;
};

const birthOf = ({ dob, hour, gender }: BirthInput) => ({ dob, hour, gender });

export const streamReading = (birth: BirthInput, request: ReadingRequest, fresh: boolean, token: Token, onText: (t: string) => void, signal: AbortSignal) =>
  stream('/api/reading', { birth: birthOf(birth), viewYear: birth.viewYear, ...request, fresh }, token, onText, signal);

export async function streamChat(birth: BirthInput, messages: ChatMessage[], token: Token, onText: (t: string) => void, signal: AbortSignal): Promise<Result> {
  const body = { birth: birthOf(birth), viewYear: birth.viewYear, messages: messages.slice(-12).map((m) => ({ ...m, text: hideName(m.text, birth.name) })) };
  return await stream('/api/chat', body, token, onText, signal) as Result;
}

/** null khi yêu cầu không còn tồn tại trên máy chủ. */
export async function readingJob(id: string, signal: AbortSignal): Promise<ReadingJob | null> {
  const response = await fetch(`/api/reading/${id}`, { signal });
  if (response.status === 404) return null;
  if (!response.ok) throw await failure(response);
  return (await response.json() as { job: ReadingJob }).job;
}
