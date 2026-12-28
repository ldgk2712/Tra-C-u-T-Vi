import { BRANCHES, STEMS } from '../src/core/canChi';
import { HOA_NAMES, PALACE_TOPICS } from '../src/core/constants';
import { TU_HOA_BY_STEM } from '../src/core/tuHoa';
import type { AiMessage, AiPrompt } from './prompts';

const CAN_CHI_PAIRS = STEMS.flatMap((stem, s) =>
  BRANCHES.filter((_, b) => s % 2 === b % 2).map((branch) => `${stem} ${branch}`),
);

const TU_HOA_STARS = Object.values(TU_HOA_BY_STEM).flatMap((t) => [t.loc, t.quyen, t.khoa, t.ky]);

const EXTRA_ASTRO_TERMS = [
  'Thiên Phủ', 'Thiên Tướng', 'Thất Sát',
  'Địa Không', 'Địa Kiếp', 'Kình Dương', 'Đà La', 'Hỏa Tinh', 'Linh Tinh',
  'Thiên Khôi', 'Thiên Việt', 'Thiên Mã', 'Lộc Tồn',
  'Thái Tuế', 'Tang Môn', 'Bạch Hổ', 'Thiên Khốc', 'Thiên Hư',
  'Đào Hoa', 'Hồng Loan', 'Thiên Hỷ', 'Cô Thần', 'Quả Tú',
  'Thiên Hình', 'Thiên Riêu', 'Long Trì', 'Phượng Các', 'Ân Quang', 'Thiên Quý',
  'Quốc Ấn', 'Đường Phù', 'Thiên Không', 'Vô Chính Diệu',
  'Tràng Sinh', 'Lâm Quan', 'Đế Vượng', 'Bệnh Phù', 'Đại Vận', 'Tiểu Hạn',
  'Tứ Hóa', 'Bản Mệnh', 'Cục Mệnh', 'Âm Dương',
];

const TU_VI_TERMS = new Set(
  [...Object.keys(PALACE_TOPICS), ...HOA_NAMES, ...TU_HOA_STARS, ...CAN_CHI_PAIRS, ...EXTRA_ASTRO_TERMS]
    .map((term) => term.toLowerCase()),
);

const isAstrologyTerm = (phrase: string) => {
  const lower = phrase.toLowerCase().replace(/\s+/g, ' ').trim();
  const core = lower.replace(/^(?:cung|sao|tuổi|năm)\s+/, '');
  return TU_VI_TERMS.has(lower) || TU_VI_TERMS.has(core);
};

const NAME_INTRO = /((?:[Tt]ôi|[Mm]ình|[Ee]m|[Aa]nh|[Cc]hị|[Cc]on|[Cc]háu)\s+tên(?:\s+là)?|[Tt]ên\s+(?:tôi|mình|em|anh|chị|con|cháu|chồng|vợ|mẹ|bố|ba)(?:\s+(?:tôi|mình|em|anh))?\s+là|(?:[Hh]ọ(?:\s+và)?\s+tên|[Tt]ên\s+đầy\s+đủ)\s*(?:là|:))\s+(\p{Lu}[\p{L}]*(?:\s+\p{Lu}[\p{L}]*){0,4})/gu;

const RULES: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, '[email]'],
  [/https?:\/\/\S+|www\.\S+/gi, '[liên kết]'],
  [/\b\d{1,2}\s*[/.-]\s*\d{1,2}\s*[/.-]\s*(?:19|20)?\d{2}\b/g, '[ngày]'],
  [/\b(?:19|20)\d{2}-\d{1,2}-\d{1,2}\b/g, '[ngày]'],
  [/(?:ngày|mùng|mồng)\s*\d{1,2}\s*tháng\s*\d{1,2}(?:\s*năm\s*\d{4})?/giu, '[ngày]'],
  // CCCD/CMND có nhãn rõ ràng (giữ lại nhãn để giữ mạch câu).
  [/((?:CCCD|CMND|căn\s+cước(?:\s+công\s+dân)?)\s*(?:là|số|:|#|-)?\s*)\d(?:[\s.-]{0,3}\d){7,}/giu, '$1[số]'],
  // Số điện thoại quốc tế hoặc có mã vùng trong ngoặc: (090) 123-4567, +84 (0)912 345 678...
  [/(?:\(\s*\+\s?\d{1,3}\s*\)|\+\s?\d{1,3}|\(\s*0\d{1,3}\s*\))(?:[\s.-]*\(\s*0?\d{0,3}\s*\))?(?:[\s.-]*\d){7,}/g, '[số]'],
  // Số điện thoại, căn cước, tài khoản: từ 9 chữ số, có thể cách bằng dấu chấm, gạch hoặc khoảng trắng.
  [/(?:\+\s?)?\d(?:[\s.-]{0,3}\d){8,}/g, '[số]'],
];

export const anonymizeText = (text: string) =>
  RULES.reduce((t, [pattern, label]) => t.replace(pattern, label), text)
    // Chỉ bắt tên viết hoa đứng ngay sau lời giới thiệu, bỏ qua tên sao, cung và can chi.
    .replace(NAME_INTRO, (match, prefix: string, candidate: string) => (isAstrologyTerm(candidate) ? match : `${prefix} [tên]`));

/** Bước cuối trước khi dữ liệu rời máy chủ. Phần lá số vốn không có tên hay ngày sinh. */
export function anonymize(prompt: AiPrompt): AiPrompt {
  return { system: prompt.system, messages: prompt.messages.map((m): AiMessage => ({ role: m.role, text: anonymizeText(m.text) })) };
}
