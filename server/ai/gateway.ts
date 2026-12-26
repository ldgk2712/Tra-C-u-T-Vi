import type { AiPrompt } from '../prompts';
import type { Problem } from './quality';
import { AiError, ProviderError, routeId, type AiTask, type FailureKind, type Route } from './types';

const SECOND = 1000;
const HOUR = 3_600_000;
const MAX_COOLDOWN = 24 * HOUR;
/** Thời gian nghỉ sau lỗi khi dịch vụ không nói cần chờ bao lâu. */
const COOLDOWN: Record<FailureKind, number> = {
  quota: 60 * SECOND, unavailable: 30 * SECOND, timeout: 60 * SECOND, config: HOUR, paid: MAX_COOLDOWN, output: 0, truncated: 0,
};

export type AiEvent = { t: string } | { reset: true } | { model: string };

export interface StreamOptions {
  task: AiTask;
  signal: AbortSignal;
  check?: (text: string) => Problem | null;
}

export interface Ai {
  readonly configured: boolean;
  stream(prompt: AiPrompt, options: StreamOptions): AsyncIterable<AiEvent>;
}

export interface GatewayOptions {
  /** Không nhận được gì trong khoảng này thì coi là treo. */
  idleMs?: number;
  /** Dù vẫn có tín hiệu, quá khoảng này mà chưa có chữ thì đổi nhà cung cấp. */
  firstTextMs?: number;
  now?: () => number;
  log?: (message: string) => void;
}

/** Bỏ phần <think>…</think> mà một số model mở để lẫn vào câu trả lời, kể cả khi thẻ bị cắt giữa hai mẩu. */
export async function* withoutThinking(source: AsyncIterable<string>): AsyncGenerator<string> {
  let buffer = '';
  let thinking = false;
  for await (const piece of source) {
    buffer += piece;
    let out = '';
    for (;;) {
      const tag = thinking ? '</think>' : '<think>';
      const at = buffer.indexOf(tag);
      if (at >= 0) {
        if (!thinking) out += buffer.slice(0, at);
        buffer = buffer.slice(at + tag.length);
        thinking = !thinking;
        continue;
      }
      // Giữ lại đuôi có thể là đầu của một thẻ.
      let keep = Math.min(tag.length - 1, buffer.length);
      while (keep && !tag.startsWith(buffer.slice(-keep))) keep--;
      if (!thinking) out += buffer.slice(0, buffer.length - keep);
      buffer = buffer.slice(buffer.length - keep);
      break;
    }
    yield out;
  }
  if (!thinking && buffer) yield buffer;
}

/** Thử lần lượt các tuyến miễn phí. Tuyến vừa lỗi được cho nghỉ một thời gian để không gọi phí lượt. */
export class AiGateway implements Ai {
  private readonly resting = new Map<string, number>();
  private readonly failures = new Map<string, number>();
  private readonly idleMs: number;
  private readonly firstTextMs: number;
  private readonly now: () => number;
  private readonly log: (message: string) => void;

  constructor(private readonly routes: Record<AiTask, Route[]>, { idleMs = 25 * SECOND, firstTextMs = 60 * SECOND, now = Date.now, log = console.warn }: GatewayOptions = {}) {
    this.idleMs = idleMs; this.firstTextMs = firstTextMs; this.now = now; this.log = log;
  }

  get configured() { return this.routes.reading.length > 0; }

  private restUntil(route: Route, task: AiTask) {
    const id = routeId(route);
    return Math.max(...[id, `${task}/${id}`, route.provider.id].map((key) => this.resting.get(key) ?? 0));
  }

  private rest(route: Route, task: AiTask, error: ProviderError) {
    const id = routeId(route);
    const count = (this.failures.get(id) ?? 0) + 1;
    this.failures.set(id, count);
    const wait = error.retryAfterMs ?? (error.kind === 'unavailable' || error.kind === 'timeout' ? COOLDOWN[error.kind] * 2 ** Math.min(count - 1, 5) : COOLDOWN[error.kind]);
    // Lỗi cấu hình có thể chỉ đúng với một việc, ví dụ hỏi đáp đòi nơi không thu thập dữ liệu.
    const key = error.scope === 'provider' ? route.provider.id : error.kind === 'config' ? `${task}/${id}` : id;
    if (wait > 0) this.resting.set(key, this.now() + Math.min(wait, MAX_COOLDOWN));
    this.log(`[ai] ${id} ${error.kind}: ${error.message}${wait ? ` (nghỉ ${Math.round(wait / SECOND)}s)` : ''}`);
  }

  /** Gọi một tuyến, có canh giờ cho từng mẩu và tự hủy khi treo. */
  private async *attempt(route: Route, prompt: AiPrompt, task: AiTask, outer: AbortSignal): AsyncGenerator<string> {
    const inner = new AbortController();
    const source = withoutThinking(route.provider.stream({ model: route.model, prompt, task, signal: AbortSignal.any([outer, inner.signal]) }))[Symbol.asyncIterator]();
    const started = this.now();
    let hasText = false;
    try {
      for (;;) {
        let timer: NodeJS.Timeout | undefined;
        const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new ProviderError('timeout', `không phản hồi sau ${this.idleMs}ms`)), this.idleMs); });
        const next = source.next();
        next.catch(() => {});
        const part = await Promise.race([next, late]).finally(() => clearTimeout(timer));
        if (part.done) return;
        if (part.value.trim()) hasText = true;
        else if (!hasText && this.now() - started > this.firstTextMs) throw new ProviderError('timeout', 'suy nghĩ quá lâu');
        if (part.value) yield part.value;
      }
    } finally {
      inner.abort();
    }
  }

  async *stream(prompt: AiPrompt, { task, signal, check }: StreamOptions): AsyncGenerator<AiEvent> {
    const routes = this.routes[task];
    if (!routes.length) throw new AiError(503, 'Dịch vụ luận giải AI chưa được bật trên máy chủ này. Lá số của bạn vẫn dùng bình thường.');
    // Bài dùng được nhưng chưa đạt; chỉ giao khi không tuyến nào viết tốt hơn.
    let spare: { text: string; label: string } | null = null;

    for (const route of routes) {
      if (this.restUntil(route, task) > this.now()) continue;
      let text = '';
      let failure: ProviderError;
      try {
        for await (const t of this.attempt(route, prompt, task, signal)) { text += t; yield { t }; }
        const problem = check?.(text) ?? null;
        if (!problem) {
          this.failures.delete(routeId(route));
          yield { model: route.label };
          return;
        }
        if (problem.severity === 'soft') spare ??= { text, label: route.label };
        failure = new ProviderError('output', problem.reason);
      } catch (error) {
        if (signal.aborted) throw error;
        failure = error instanceof ProviderError ? error : new ProviderError('unavailable', String(error));
        if (failure.kind === 'truncated' && check?.(text)?.severity !== 'hard') spare ??= { text, label: route.label };
      }
      this.rest(route, task, failure);
      if (text) yield { reset: true };
    }

    if (spare) { yield { t: spare.text }; yield { model: spare.label }; return; }
    const minutes = Math.ceil((Math.min(...routes.map((r) => this.restUntil(r, task))) - this.now()) / 60_000);
    throw new AiError(503, `Các dịch vụ AI miễn phí đang hết lượt hoặc gián đoạn. ${minutes > 0 && minutes <= 90 ? `Thử lại sau khoảng ${minutes} phút.` : 'Vui lòng thử lại sau.'} Lá số của bạn vẫn dùng bình thường.`);
  }
}
