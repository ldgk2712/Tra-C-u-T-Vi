import { GoogleGenAI } from '@google/genai';
import type { AiPrompt } from './prompts';

export class AiError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

export interface AiProvider {
  readonly configured: boolean;
  stream(prompt: AiPrompt, signal: AbortSignal): AsyncIterable<string>;
}

/** Thông điệp gửi cho người dùng; chi tiết lỗi chỉ nằm trong log máy chủ. */
function toAiError(error: unknown): AiError {
  if (error instanceof AiError) return error;
  const status = (error as { status?: number }).status;
  console.error('[gemini]', status ?? '', (error as Error).message?.slice(0, 300));
  if (status === 429) return new AiError(429, 'Dịch vụ AI đang quá tải. Vui lòng thử lại sau ít phút.');
  if (status === 400 || status === 401 || status === 403 || status === 404) {
    return new AiError(503, 'Dịch vụ luận giải AI chưa được cấu hình đúng. Lá số của bạn không bị ảnh hưởng.');
  }
  return new AiError(502, 'Không nhận được phản hồi từ dịch vụ AI. Vui lòng thử lại.');
}

export function geminiProvider(env: NodeJS.ProcessEnv): AiProvider {
  const apiKey = env.GEMINI_API_KEY || env.API_KEY;
  const model = env.GEMINI_MODEL || 'gemini-3.6-flash';
  const client = apiKey
    ? new GoogleGenAI({ apiKey, httpOptions: env.GEMINI_BASE_URL ? { baseUrl: env.GEMINI_BASE_URL } : undefined })
    : null;

  return {
    configured: client !== null,
    async *stream(prompt, signal) {
      if (!client) throw new AiError(503, 'Dịch vụ luận giải AI chưa được bật trên máy chủ này. Lá số của bạn vẫn dùng bình thường.');
      let produced = false;
      try {
        const chunks = await client.models.generateContentStream({
          model,
          contents: prompt.messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
          config: { systemInstruction: prompt.system, abortSignal: signal },
        });
        for await (const chunk of chunks) {
          const text = chunk.text;
          if (text) { produced = true; yield text; }
        }
      } catch (error) {
        throw toAiError(error);
      }
      if (!produced) throw new AiError(502, 'AI không tạo được nội dung cho yêu cầu này. Vui lòng thử lại hoặc chọn chủ đề khác.');
    },
  };
}
