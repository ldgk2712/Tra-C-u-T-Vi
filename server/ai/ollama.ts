import { chatMessages, lines, post } from './openaiCompatible';
import { MAX_OUTPUT_TOKENS, ProviderError, type Provider } from './types';

/** Dùng API gốc của Ollama vì API kiểu OpenAI không cho đặt num_ctx, khiến lá số dài bị cắt âm thầm. */
export const ollamaProvider = (base: string): Provider => ({
  id: 'ollama',
  async *stream({ model, prompt, task, signal }) {
    const body = await post(`${base.replace(/\/+$/, '')}/api/chat`, {}, {
      model, stream: true, messages: chatMessages({ prompt }), options: { num_ctx: 16_384, num_predict: MAX_OUTPUT_TOKENS[task], temperature: 0.6 },
    }, signal);
    for await (const line of lines(body)) {
      if (!line) continue;
      const chunk = JSON.parse(line) as { message?: { content?: string }; done?: boolean; done_reason?: string; error?: string };
      if (chunk.error) throw new ProviderError('unavailable', chunk.error);
      yield chunk.message?.content ?? '';
      if (chunk.done_reason === 'length') throw new ProviderError('truncated', 'length');
    }
  },
});
