import type { AiPrompt } from '../prompts';

export type ProviderId = 'proxy' | 'gemini' | 'groq' | 'openrouter' | 'ollama';
/** `reading` chỉ gồm dữ kiện lá số; `chat` có thêm chữ do người dùng tự gõ nên cần kín hơn. */
export type AiTask = 'reading' | 'chat';

/** Lỗi trả cho người dùng, thông điệp đã an toàn để hiển thị. */
export class AiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

/**
 * quota: hết lượt miễn phí · unavailable: dịch vụ lỗi · timeout: quá lâu · config: khóa hoặc model sai
 * paid: dịch vụ báo có tính phí · output: nội dung hỏng · truncated: bài bị cắt giữa chừng
 */
export type FailureKind = 'quota' | 'unavailable' | 'timeout' | 'config' | 'paid' | 'output' | 'truncated';

/** Lỗi nội bộ của một nhà cung cấp, để gateway quyết định bước tiếp theo. */
export class ProviderError extends Error {
  constructor(
    readonly kind: FailureKind,
    message: string,
    /** `provider`: mọi model của nhà cung cấp này đều bị ảnh hưởng. */
    readonly scope: 'route' | 'provider' = 'route',
    readonly retryAfterMs?: number,
  ) { super(message); }
}

export interface CallOptions { model: string; prompt: AiPrompt; task: AiTask; signal: AbortSignal }

export interface Provider {
  readonly id: ProviderId;
  /** Sinh từng phần chữ. Chuỗi rỗng là tín hiệu "vẫn đang làm" (ví dụ model đang suy nghĩ). */
  stream(call: CallOptions): AsyncIterable<string>;
}

export interface Route { provider: Provider; model: string; label: string }
export const routeId = (r: Route) => `${r.provider.id}:${r.model}`;

/** Bài luận tiếng Việt dài nhất khoảng 1.200 từ; Groq tính cả số này vào hạn mức 8.000 token mỗi phút. */
export const MAX_OUTPUT_TOKENS: Record<AiTask, number> = { reading: 4000, chat: 1500 };

/** Phân loại mã HTTP theo cách dùng chung cho mọi nhà cung cấp. */
export function httpFailure(status: number, detail: string, retryAfter?: string | null): ProviderError {
  const seconds = Number(retryAfter);
  const wait = retryAfter && seconds >= 0 ? seconds * 1000 : undefined;
  const message = `HTTP ${status} ${detail.replace(/\s+/g, ' ').slice(0, 200)}`;
  if (status === 429) return new ProviderError('quota', message, /per-day|free-models/i.test(detail) ? 'provider' : 'route', wait);
  if (status === 402) return new ProviderError('paid', message, 'provider');
  if (status === 401) return new ProviderError('config', message, 'provider');
  if (status === 403 || status === 404) return new ProviderError('config', message);
  if (status === 408 || status >= 500) return new ProviderError('unavailable', message, 'route', wait);
  // 400, 413, 422: riêng yêu cầu này không hợp, lần khác vẫn có thể dùng được.
  return new ProviderError('output', message);
}
