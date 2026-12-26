import { MAX_OUTPUT_TOKENS, ProviderError, httpFailure, type AiTask, type CallOptions, type Provider, type ProviderId } from './types';

/** Đọc từng dòng của một phản hồi truyền dần. */
export async function* lines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let buffer = '';
  for await (const chunk of body as unknown as AsyncIterable<Uint8Array>) {
    buffer += decoder.decode(chunk, { stream: true });
    const parts = buffer.split('\n');
    buffer = parts.pop()!;
    for (const line of parts) yield line.trimEnd();
  }
  if (buffer) yield buffer;
}

export async function post(url: string, headers: Record<string, string>, body: object, signal: AbortSignal, connectTimeoutMs?: number) {
  let response: Response;
  let timedOut = false;
  const controller = connectTimeoutMs ? new AbortController() : undefined;
  const onAbort = controller ? () => controller.abort(signal.reason) : undefined;
  if (controller && onAbort) {
    if (signal.aborted) controller.abort(signal.reason);
    else signal.addEventListener('abort', onAbort, { once: true });
  }
  const timer = controller
    ? setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, connectTimeoutMs)
    : undefined;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller?.signal ?? signal,
    });
  } catch (error) {
    if (onAbort) signal.removeEventListener('abort', onAbort);
    if (signal.aborted) throw error;
    if (timedOut || (error instanceof Error && error.name === 'TimeoutError')) {
      throw new ProviderError('timeout', `không kết nối được sau ${connectTimeoutMs}ms`, 'provider');
    }
    throw new ProviderError('unavailable', String((error as Error).cause ?? error));
  } finally {
    // Chỉ hủy bộ hẹn giờ kết nối; giữ việc chuyển tiếp abort của `signal` cho lúc đọc luồng.
    if (timer) clearTimeout(timer);
  }
  if (!response.ok) throw httpFailure(response.status, await response.text().catch(() => ''), response.headers.get('retry-after'));
  if (!response.body) throw new ProviderError('unavailable', 'phản hồi rỗng');
  return response.body;
}

export const chatMessages = ({ prompt }: Pick<CallOptions, 'prompt'>) => [
  { role: 'system', content: prompt.system },
  ...prompt.messages.map((m) => ({ role: m.role === 'model' ? 'assistant' : 'user', content: m.text })),
];

interface Chunk {
  choices?: { delta?: { content?: string | null }; finish_reason?: string | null }[];
  usage?: { cost?: number };
  error?: { code?: number | string; message?: string };
}

interface Options {
  id: ProviderId;
  url: string;
  apiKey: string;
  /** Tham số riêng của từng dịch vụ. */
  extra: (model: string, task: AiTask) => object;
  connectTimeoutMs?: number;
}

function openAiCompatible({ id, url, apiKey, extra, connectTimeoutMs }: Options): Provider {
  return {
    id,
    async *stream({ model, prompt, task, signal }) {
      const body = await post(url, { Authorization: `Bearer ${apiKey}` }, {
        model, stream: true, messages: chatMessages({ prompt }), temperature: 0.6, ...extra(model, task),
      }, signal, connectTimeoutMs);
      for await (const line of lines(body)) {
        if (!line.startsWith('data:')) { if (line) yield ''; continue; }
        const data = line.slice(5).trim();
        if (data === '[DONE]') return;
        const chunk = JSON.parse(data) as Chunk;
        if (chunk.error) throw httpFailure(Number(chunk.error.code) || 502, chunk.error.message ?? '');
        const choice = chunk.choices?.[0];
        yield choice?.delta?.content ?? '';
        if (choice?.finish_reason === 'length') throw new ProviderError('truncated', 'length');
        if (choice?.finish_reason === 'content_filter' || choice?.finish_reason === 'error') throw new ProviderError('output', choice.finish_reason);
        // Chốt chặn cuối: dịch vụ báo có phí dù đã yêu cầu giá 0.
        if ((chunk.usage?.cost ?? 0) > 0) throw new ProviderError('paid', `chi phí ${chunk.usage!.cost}`, 'provider');
      }
    },
  };
}

export function proxyCompletionsUrl(base: string): string {
  const trimmed = base.trim().replace(/\/+$/, '');
  if (trimmed.endsWith('/chat/completions')) return trimmed;
  if (trimmed.endsWith('/v1')) return `${trimmed}/chat/completions`;
  return `${trimmed}/v1/chat/completions`;
}

export function proxyProvider(apiKey: string, base: string, connectTimeoutMs = 8_000): Provider {
  const inner = openAiCompatible({
    id: 'proxy',
    apiKey,
    url: proxyCompletionsUrl(base),
    extra: (_model, task) => ({ max_tokens: MAX_OUTPUT_TOKENS[task] }),
    connectTimeoutMs,
  });
  return {
    id: 'proxy',
    async *stream(call) {
      try {
        yield* inner.stream(call);
      } catch (error) {
        if (error instanceof ProviderError && (error.kind === 'unavailable' || error.kind === 'timeout') && error.scope !== 'provider') {
          throw new ProviderError(error.kind, error.message, 'provider', error.retryAfterMs);
        }
        throw error;
      }
    },
  };
}

export const groqProvider = (apiKey: string, base = 'https://api.groq.com/openai/v1') => openAiCompatible({
  id: 'groq', apiKey, url: `${base}/chat/completions`,
  extra: (model, task) => ({
    max_completion_tokens: MAX_OUTPUT_TOKENS[task],
    ...(model.includes('gpt-oss') ? { reasoning_effort: 'low', include_reasoning: false } : model.startsWith('qwen/') ? { reasoning_effort: 'none' } : {}),
  }),
});

export const openRouterProvider = (apiKey: string, base = 'https://openrouter.ai/api/v1') => openAiCompatible({
  id: 'openrouter', apiKey, url: `${base}/chat/completions`,
  extra: (_model, task) => ({
    max_tokens: MAX_OUTPUT_TOKENS[task],
    usage: { include: true },
    provider: {
      // Giá trần bằng 0: không có máy chủ miễn phí thì yêu cầu bị từ chối thay vì chuyển sang bản trả phí.
      max_price: { prompt: 0, completion: 0, request: 0 },
      // Câu hỏi có chữ người dùng tự gõ chỉ đi tới nơi cam kết không thu thập dữ liệu.
      data_collection: task === 'chat' ? 'deny' : 'allow',
    },
  }),
});
