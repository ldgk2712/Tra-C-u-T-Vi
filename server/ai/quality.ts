import { citationsIn } from '../../src/core/citations';
import type { Chart } from '../../src/core/types';

const FOREIGN = /[\u0400-\u04ff\u0600-\u06ff\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/g;
const VIETNAMESE = /[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/gi;

export interface Problem { severity: 'hard' | 'soft'; reason: string }

export function languageProblem(text: string): Problem | null {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  if (letters < 40) return { severity: 'hard', reason: 'quá ngắn hoặc rỗng' };
  if ((text.match(FOREIGN)?.length ?? 0) > 4) return { severity: 'hard', reason: 'lẫn chữ nước ngoài' };
  // Văn bản tiếng Việt bình thường có trên 20% chữ mang dấu.
  if ((text.match(VIETNAMESE)?.length ?? 0) / letters < 0.1) return { severity: 'hard', reason: 'không phải tiếng Việt có dấu' };
  return null;
}

/** Kiểm tra bài luận trước khi giao cho người dùng: đúng tiếng Việt, có căn cứ, và căn cứ phần lớn khớp lá số. */
export function readingProblem(chart: Chart, text: string): Problem | null {
  const language = languageProblem(text);
  if (language) return language;
  const citations = citationsIn(chart, text);
  if (citations.length === 0) return { severity: 'soft', reason: 'không dẫn căn cứ nào' };
  const wrong = citations.filter((c) => c.branch === null).length;
  return wrong > 1 && wrong / citations.length > 0.4 ? { severity: 'soft', reason: `${wrong}/${citations.length} căn cứ sai` } : null;
}
