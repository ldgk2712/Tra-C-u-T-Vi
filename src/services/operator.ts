export const APPS = {
  claude: { name: 'Claude', open: 'https://claude.ai/new', connect: 'https://claude.ai/customize/connectors' },
  chatgpt: { name: 'ChatGPT', open: 'https://chatgpt.com/', connect: 'https://chatgpt.com/plugins' },
  gemini: { name: 'Gemini', open: 'https://gemini.google.com/app', connect: null },
} as const;
export type AppId = keyof typeof APPS;
export const APP_IDS = Object.keys(APPS) as AppId[];

export interface QueueJob {
  id: string; title: string; viewYear: number; note: string; model: string; client: string; pinned: string;
  status: 'queued' | 'processing' | 'review' | 'done' | 'failed'; createdAt: number; updatedAt: number; text?: string;
}
export interface QueueSettings { primary: AppId; escalateMinutes: number; apiFallback: boolean; reviewAll: boolean }
export interface QueueState { settings: QueueSettings; open: QueueJob[]; recent: QueueJob[]; mcp: Record<AppId, string> | null; api: boolean }

export class OperatorError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export async function operator<T>(token: string | null, path = '', init?: { method: 'PUT' | 'POST'; body: object }): Promise<T> {
  const response = await fetch(`/api/operator${path}`, {
    method: init?.method, body: init && JSON.stringify(init.body),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token ?? ''}` },
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new OperatorError(response.status, data?.error ?? 'Máy chủ gặp lỗi. Vui lòng thử lại.');
  return data as T;
}
