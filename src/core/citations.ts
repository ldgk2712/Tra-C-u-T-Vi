import { natalStars } from './analysis';
import type { Chart, Palace } from './types';

/** AI được yêu cầu ghi căn cứ theo dạng [[Tên sao|Tên cung]]; phần này đối chiếu từng căn cứ với lá số thật. */
const PATTERN = /\[\[([^\]|]+)\|([^\]|]+)\]\]/g;

export interface Citation { star: string; palace: string; branch: number | null }

const stripMarkdown = (text: string) => text.replace(/[*_`]+/g, '');

const fold = (text: string) =>
  stripMarkdown(text)
    .trim()
    .toLowerCase()
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .replace(/^(?:cung|sao)\s+/, '')
    .replace(/hỉ/g, 'hỷ')
    .replace(/\s*\([^)]*\)$/, '')
    .replace(/^lưu\s+(?!hà\b)/, 'l.')
    .replace(/^l\.\s*/, 'l.');

const PALACE_ALIAS_TO_CANONICAL: Record<string, string> = {
  'mệnh': 'mệnh',
  'phụ': 'phụ mẫu',
  'phụ mẫu': 'phụ mẫu',
  'phúc': 'phúc đức',
  'phúc đức': 'phúc đức',
  'điền': 'điền trạch',
  'điền trạch': 'điền trạch',
  'quan': 'quan lộc',
  'sự nghiệp': 'quan lộc',
  'quan lộc': 'quan lộc',
  'nô': 'nô bộc',
  'bộc': 'nô bộc',
  'nô bộc': 'nô bộc',
  'di': 'thiên di',
  'thiên di': 'thiên di',
  'tật': 'tật ách',
  'tật ách': 'tật ách',
  'tài': 'tài bạch',
  'tài bạch': 'tài bạch',
  'tử': 'tử tức',
  'tử tức': 'tử tức',
  'phối': 'phu thê',
  'phu thê': 'phu thê',
  'huynh': 'huynh đệ',
  'huynh đệ': 'huynh đệ',
};

const canonicalPalace = (name: string): string => {
  const folded = fold(name);
  return PALACE_ALIAS_TO_CANONICAL[folded] ?? folded;
};

function hasStar(palace: Palace, star: string): boolean {
  const names = [...natalStars(palace), ...palace.annualStars].map((s) => fold(s.name));
  if (palace.isTuan) names.push('tuần');
  if (palace.isTriet) names.push('triệt');
  if (palace.isThan) names.push('thân');
  names.push(fold(palace.trangSinh));
  if (palace.mainStars.length === 0) names.push('vô chính diệu');
  return names.includes(fold(star));
}

/** `branch` là cung khớp trong lá số, hoặc null nếu sao đó không đóng ở cung đó. */
export function checkCitation(chart: Chart, star: string, palaceName: string): Citation {
  const cleanStar = stripMarkdown(star).trim();
  const cleanPalace = stripMarkdown(palaceName).trim();
  const targetPalace = canonicalPalace(cleanPalace);
  const palace = chart.palaces.find((p) => canonicalPalace(p.name) === targetPalace);
  return { star: cleanStar, palace: cleanPalace, branch: palace && hasStar(palace, cleanStar) ? palace.branch : null };
}

export function citationsIn(chart: Chart, text: string): Citation[] {
  return [...text.matchAll(PATTERN)].map((m) => checkCitation(chart, m[1], m[2]));
}

/** Đổi căn cứ thành liên kết markdown để phần hiển thị vẽ lại thành nhãn. */
export function linkCitations(chart: Chart, text: string): string {
  return text
    .replace(PATTERN, (_, star: string, palace: string) => {
      const c = checkCitation(chart, star, palace);
      return `[${c.star} · ${c.palace}](#${c.branch === null ? 'sai' : `cung-${c.branch}`})`;
    })
    // Căn cứ đang được viết dở khi truyền từng phần.
    .replace(/\[\[[^\]]*\]?$/, '');
}
