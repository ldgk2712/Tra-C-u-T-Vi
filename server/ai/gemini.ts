import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { MAX_OUTPUT_TOKENS, ProviderError, httpFailure, type Provider } from './types';

/** Google trả thời gian chờ trong nội dung lỗi, dạng "retryDelay": "34s". */
const retryDelay = (message: string) => /retryDelay[^\d]*(\d+)/.exec(message)?.[1];

export function geminiProvider(apiKey: string, baseUrl?: string): Provider {
  const client = new GoogleGenAI({ apiKey, httpOptions: baseUrl ? { baseUrl } : undefined });
  return {
    id: 'gemini',
    async *stream({ model, prompt, task, signal }) {
      try {
        const chunks = await client.models.generateContentStream({
          model,
          contents: prompt.messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
          config: {
            systemInstruction: prompt.system, abortSignal: signal,
            // Phần suy nghĩ cũng tính vào trần này.
            maxOutputTokens: MAX_OUTPUT_TOKENS[task] * 2,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          },
        });
        for await (const chunk of chunks) {
          yield chunk.text ?? '';
          const reason = chunk.candidates?.[0]?.finishReason as string | undefined;
          if (reason === 'MAX_TOKENS') throw new ProviderError('truncated', 'MAX_TOKENS');
          if (reason && reason !== 'STOP') throw new ProviderError('output', reason);
          if (chunk.promptFeedback?.blockReason) throw new ProviderError('output', String(chunk.promptFeedback.blockReason));
        }
      } catch (error) {
        if (error instanceof ProviderError || signal.aborted) throw error;
        const { status, message = '' } = error as { status?: number; message?: string };
        if (!status) throw new ProviderError('unavailable', message.slice(0, 200));
        // Khóa sai được Google báo bằng mã 400.
        throw httpFailure(/API[_ ]key/i.test(message) && status === 400 ? 401 : status, message, retryDelay(message));
      }
    },
  };
}
