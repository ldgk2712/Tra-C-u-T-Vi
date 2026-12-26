import { natalStars } from './analysis';
import type { Chart, Palace } from './types';

/** AI được yêu cầu ghi căn cứ theo dạng [[Tên sao|Tên cung]]; phần này đối chiếu từng căn cứ với lá số thật. */
const PATTERN = /\[\[([^\]|]+)\|([^\]|]+)\]\]/g;

export interface Citation { star: string; palace: string; branch: number | null }

const fold = (text: string) => text.trim().toLowerCase().normalize('NFC').replace(/^(cung|sao) /, '').replace(/hỉ/g, 'hỷ').replace(/\s*\([^)]*\)$/, '').replace(/^lưu (?!hà)/, 'l.');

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
  const palace = chart.palaces.find((p) => fold(p.name) === fold(palaceName));
  return { star: star.trim(), palace: palaceName.trim(), branch: palace && hasStar(palace, star) ? palace.branch : null };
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
