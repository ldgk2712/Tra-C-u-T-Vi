import type { ReadingRequest } from '../core/readings';
import type { BirthInput } from '../core/types';

export interface ChatMessage { role: 'user' | 'model'; text: string }

type Token = () => Promise<string | null>;

async function stream(path: string, body: object, token: Token, onText: (full: string) => void, signal: AbortSignal): Promise<string> {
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
  if (!response.ok || !response.body) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error ?? 'Máy chủ gặp lỗi. Vui lòng thử lại.');
  }

  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let full = '';
  let buffer = '';
  let done = false;
  for (;;) {
    const part = await reader.read();
    if (part.done) break;
    buffer += part.value;
    const lines = buffer.split('\n');
    buffer = lines.pop()!;
    for (const line of lines) {
      if (!line) continue;
      const event = JSON.parse(line) as { t?: string; done?: true; error?: string };
      if (event.error) throw new Error(event.error);
      if (event.done) done = true;
      if (event.t) { full += event.t; onText(full); }
    }
  }
  if (!done) throw new Error('Kết nối bị ngắt giữa chừng. Vui lòng thử lại.');
  return full;
}

const birthOf = ({ dob, hour, gender }: BirthInput) => ({ dob, hour, gender });

export const streamReading = (birth: BirthInput, request: ReadingRequest, fresh: boolean, token: Token, onText: (t: string) => void, signal: AbortSignal) =>
  stream('/api/reading', { birth: birthOf(birth), viewYear: birth.viewYear, ...request, fresh }, token, onText, signal);

export const streamChat = (birth: BirthInput, messages: ChatMessage[], token: Token, onText: (t: string) => void, signal: AbortSignal) =>
  stream('/api/chat', { birth: birthOf(birth), viewYear: birth.viewYear, messages: messages.slice(-12) }, token, onText, signal);
