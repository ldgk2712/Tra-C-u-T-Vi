import { geminiProvider } from './gemini';
import { ollamaProvider } from './ollama';
import { groqProvider, openRouterProvider, proxyProvider } from './openaiCompatible';
import type { AiTask, Provider, ProviderId, Route } from './types';

/**
 * Model nằm trong gói miễn phí của Gemini API và Groq, tra ngày 26/12/2026.
 * Nguồn và chính sách dữ liệu của từng dịch vụ: docs/AI-GATEWAY.md.
 */
const FREE_MODELS: Record<'gemini' | 'groq', string[]> = {
  gemini: ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3-flash-preview'],
  groq: ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'],
};

/** Bài luận chỉ gửi dữ kiện lá số, nên xếp theo điểm đo và độ sẵn sàng (docs/AI-GATEWAY.md, mục Kết quả đo). */
const DEFAULT_READING = [
  'proxy', 'gemini:gemini-3-flash-preview', 'gemini:gemini-3.6-flash', 'gemini:gemini-3.5-flash-lite',
  'openrouter:google/gemma-4-31b-it:free', 'groq:qwen/qwen3.8-27b', 'gemini:gemini-3.8-flash', 'groq:openai/gpt-oss-120b', 'ollama',
];
/** Hỏi đáp có chữ người dùng tự gõ, nên ưu tiên nơi không dùng dữ liệu để huấn luyện. */
const DEFAULT_CHAT = [
  'proxy', 'groq:qwen/qwen3.8-27b', 'groq:openai/gpt-oss-120b', 'ollama', 'openrouter:google/gemma-4-31b-it:free',
  'gemini:gemini-3.5-flash-lite', 'gemini:gemini-3-flash-preview', 'gemini:gemini-3.6-flash', 'gemini:gemini-3.8-flash',
];
/** Gói miễn phí của Gemini cho phép Google dùng nội dung để cải thiện sản phẩm. */
const MAY_TRAIN = new Set<ProviderId>(['gemini']);

const list = (value: string | undefined) => (value ?? '').split(',').map((s) => s.trim()).filter(Boolean);

/** Lý do một model không được dùng vì có thể tính phí, hoặc null nếu chắc chắn miễn phí. */
export function paidRisk(provider: ProviderId, model: string, env: NodeJS.ProcessEnv): string | null {
  switch (provider) {
    case 'proxy':
      return null;
    case 'ollama':
      return /cloud$/.test(model) ? 'model Ollama Cloud không chạy trên máy của bạn' : null;
    case 'openrouter':
      return model === 'openrouter/free' || model.endsWith(':free') ? null : 'chỉ nhận model có đuôi :free';
    default:
      if (!FREE_MODELS[provider].includes(model) && !list(env.AI_EXTRA_FREE_MODELS).includes(`${provider}:${model}`)) return 'không có trong danh sách model miễn phí';
      if (!list(env.AI_FREE_ACCOUNTS).includes(provider)) return `chưa xác nhận tài khoản không bật thanh toán (thêm ${provider} vào AI_FREE_ACCOUNTS)`;
      return null;
  }
}

function providers(env: NodeJS.ProcessEnv): Partial<Record<ProviderId, Provider>> {
  const gemini = env.GEMINI_API_KEY || env.API_KEY;
  const proxyBase = env.AI_PROXY_BASE_URL?.trim();
  const proxyKey = env.AI_PROXY_API_KEY?.trim();
  const proxyTimeout = Math.max(1000, Number(env.AI_PROXY_TIMEOUT_MS) || 8_000);
  return {
    ...(proxyBase && proxyKey && { proxy: proxyProvider(proxyKey, proxyBase, proxyTimeout) }),
    ...(gemini && { gemini: geminiProvider(gemini, env.GEMINI_BASE_URL) }),
    ...(env.GROQ_API_KEY && { groq: groqProvider(env.GROQ_API_KEY, env.GROQ_BASE_URL) }),
    ...(env.OPENROUTER_API_KEY && { openrouter: openRouterProvider(env.OPENROUTER_API_KEY, env.OPENROUTER_BASE_URL) }),
    ...(env.OLLAMA_BASE_URL && { ollama: ollamaProvider(env.OLLAMA_BASE_URL) }),
  };
}

export interface AiConfig { routes: Record<AiTask, Route[]>; warnings: string[] }

/** Dựng thứ tự ưu tiên từ biến môi trường. Tuyến nào có thể tính phí đều bị loại ở đây. */
export function readConfig(env: NodeJS.ProcessEnv): AiConfig {
  const available = providers(env);
  const warnings = new Set<string>();
  if (env.AI_PROXY_BASE_URL?.trim() && !env.AI_PROXY_API_KEY?.trim()) {
    warnings.add('Bỏ qua proxy: thiếu AI_PROXY_API_KEY (không mở proxy từ xa thiếu khóa)');
  }
  const build = (names: string[], privateOnly: boolean): Route[] => names.flatMap((name) => {
    const [id, ...rest] = name.split(':');
    const provider = available[id as ProviderId];
    if (!['proxy', 'gemini', 'groq', 'openrouter', 'ollama'].includes(id)) { warnings.add(`${name}: không có nhà cung cấp này`); return []; }
    if (!provider) return [];
    if (id === 'proxy' && rest.length === 0) {
      const models = list(env.AI_PROXY_MODEL);
      if (!models.length) { warnings.add(`${name}: thiếu tên model (đặt AI_PROXY_MODEL)`); return []; }
      return models.map((model) => ({ provider, model, label: model.replace(/^.*\//, '').replace(/:free$/, '') }));
    }
    const model = rest.join(':') || (id === 'ollama' ? env.OLLAMA_MODEL ?? '' : '');
    if (!model) { warnings.add(`${name}: thiếu tên model${id === 'ollama' ? ' (đặt OLLAMA_MODEL)' : ''}`); return []; }
    const risk = paidRisk(provider.id, model, env);
    if (risk) { warnings.add(`Bỏ qua ${id}:${model}: ${risk}`); return []; }
    if (privateOnly && MAY_TRAIN.has(provider.id)) return [];
    return [{ provider, model, label: model.replace(/^.*\//, '').replace(/:free$/, '') }];
  });
  const reading = list(env.AI_ROUTES);
  const chat = list(env.AI_CHAT_ROUTES);
  const routes = {
    reading: build(reading.length ? reading : DEFAULT_READING, false),
    chat: build(chat.length ? chat : DEFAULT_CHAT, env.AI_CHAT_PRIVATE_ONLY === '1'),
  };
  return { routes, warnings: [...warnings] };
}
