import type { AiMessage, AiPrompt } from './prompts';

const RULES: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]'],
  [/https?:\/\/\S+|www\.\S+/gi, '[liên kết]'],
  [/\b\d{1,2}\s*[/.-]\s*\d{1,2}\s*[/.-]\s*(?:19|20)?\d{2}\b/g, '[ngày]'],
  [/\b(?:19|20)\d{2}-\d{1,2}-\d{1,2}\b/g, '[ngày]'],
  [/(?:ngày|mùng|mồng)\s*\d{1,2}\s*tháng\s*\d{1,2}(?:\s*năm\s*\d{4})?/giu, '[ngày]'],
  // Số điện thoại, căn cước, tài khoản: từ 9 chữ số, có thể cách bằng dấu chấm, gạch hoặc khoảng trắng.
  [/(?:\+\s?)?\d(?:[\s.-]?\d){8,}/g, '[số]'],
  // Chỉ bắt tên viết hoa đứng ngay sau lời giới thiệu, để không xóa nhầm tên sao và cung.
  [/((?:[Tt]ôi|[Mm]ình|[Ee]m|[Aa]nh|[Cc]hị|[Cc]on|[Cc]háu)\s+tên(?:\s+là)?|[Tt]ên\s+(?:tôi|mình|em|anh|chị|con|cháu|chồng|vợ|mẹ|bố|ba)(?:\s+(?:tôi|mình|em|anh))?\s+là)\s+\p{Lu}[\p{L}]*(?:\s+\p{Lu}[\p{L}]*){0,4}/gu, '$1 [tên]'],
];

export const anonymizeText = (text: string) => RULES.reduce((t, [pattern, label]) => t.replace(pattern, label), text);

/** Bước cuối trước khi dữ liệu rời máy chủ. Phần lá số vốn không có tên hay ngày sinh. */
export function anonymize(prompt: AiPrompt): AiPrompt {
  return { system: prompt.system, messages: prompt.messages.map((m): AiMessage => ({ role: m.role, text: anonymizeText(m.text) })) };
}
