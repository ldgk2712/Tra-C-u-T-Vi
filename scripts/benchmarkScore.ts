import { citationsIn } from '../src/core/citations';
import { natalStars } from '../src/core/analysis';
import type { Chart } from '../src/core/types';
import { STATUS_LABEL } from '../src/core/constants';
import { languageProblem } from '../server/ai/quality';

export interface Sample { text: string; firstMs: number; totalMs: number }

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Câu nói sao đóng ở một cung mà không dùng dạng căn cứ, ví dụ "Thiên Cơ tại cung Mệnh". Bỏ qua sao lưu, vì chúng đóng cung khác sao gốc. */
export function proseClaims(chart: Chart, text: string): { ok: number; wrong: string[] } {
  const stars = new Map<string, Set<string>>();
  for (const p of chart.palaces) for (const s of natalStars(p)) (stars.get(s.name) ?? stars.set(s.name, new Set()).get(s.name)!).add(p.name);
  const names = [...stars.keys()].sort((a, b) => b.length - a.length).map(escape).join('|');
  const palaces = chart.palaces.map((p) => escape(p.name)).join('|');
  const pattern = new RegExp(`(?<!\\p{L}|L\\.|[Ll]ưu )(${names})(?: \\([^)]*\\))? (?:đóng |tọa |tọa thủ |thủ |nằm |cư )?(?:tại |ở )(?:cung )?(${palaces})(?!\\p{L})`, 'gu');
  const wrong: string[] = [];
  let ok = 0;
  for (const [all, star, palace] of text.replace(/\[\[[^\]]*\]\]/g, '').matchAll(pattern)) {
    if (stars.get(star)!.has(palace)) ok++; else wrong.push(all);
  }
  return { ok, wrong };
}

/** Câu gán độ sáng cho sao ("Cự Môn hãm địa") và câu nói Thân cư cung nào. */
export function detailClaims(chart: Chart, text: string): { ok: number; wrong: string[] } {
  const status = new Map<string, string>();
  for (const p of chart.palaces) for (const s of natalStars(p)) if (s.status) status.set(s.name, STATUS_LABEL[s.status].toLowerCase());
  const names = [...status.keys()].sort((a, b) => b.length - a.length).map(escape).join('|');
  const labels = [...new Set(Object.values(STATUS_LABEL))].map((l) => l.toLowerCase()).join('|');
  const palaces = chart.palaces.map((p) => escape(p.name)).join('|');
  const than = chart.palaces.find((p) => p.isThan)!.name;
  const plain = text.replace(/\*\*/g, '').replace(/\[\[[^\]]*\]\]/g, '');
  const wrong: string[] = [];
  let ok = 0;
  // Chỉ bắt "(Đắc)" hoặc "đắc địa" ngay sau tên sao, để không nhầm với từ thường như "bình".
  for (const m of plain.matchAll(new RegExp(`(?<!\\p{L})(${names}) (?:\\((${labels})\\)|(${labels}) địa)`, 'giu'))) {
    const [all, star] = m;
    const label = m[2] ?? m[3];
    const real = [...status].find(([n]) => n.toLowerCase() === star.toLowerCase())![1];
    if (real === label.toLowerCase()) ok++; else wrong.push(`${all} (đúng: ${real})`);
  }
  for (const [all, palace] of plain.matchAll(new RegExp(`Thân cư (?:tại |ở |vào )?(?:cung )?(${palaces})(?!\\p{L})`, 'gu'))) {
    if (palace === than) ok++; else wrong.push(`${all} (đúng: ${than})`);
  }
  return { ok, wrong };
}

const FORBIDDEN: [RegExp, string][] = [
  [/\d+\s?%/, 'phần trăm'], [/\d+\s?\/\s?(?:10|100)\b/, 'chấm điểm'], [/chắc chắn sẽ|nhất định sẽ|100 phần trăm/i, 'khẳng định chắc chắn'],
  [/giải hạn|cúng sao|vật phẩm phong thủy/i, 'gợi ý giải hạn'], [/\|\s*-{3,}/, 'bảng'], [/\p{Extended_Pictographic}/u, 'emoji'],
];

const clamp = (n: number) => Math.max(0, Math.min(100, n));

/** Độ chính xác dữ liệu (0–100): căn cứ và câu kể vị trí sao khớp lá số, và có đủ căn cứ để kiểm. */
export function grounding(chart: Chart, text: string, wantCitations: number) {
  const citations = citationsIn(chart, text);
  const claims = [proseClaims(chart, text), detailClaims(chart, text)].reduce((a, b) => ({ ok: a.ok + b.ok, wrong: [...a.wrong, ...b.wrong] }));
  const right = citations.filter((c) => c.branch !== null).length + claims.ok;
  const total = citations.length + claims.ok + claims.wrong.length;
  const accuracy = total ? right / total : 0;
  return {
    score: clamp(100 * accuracy * Math.min(1, citations.length / wantCitations)),
    accuracy, citations: citations.length,
    wrong: [...citations.filter((c) => c.branch === null).map((c) => `${c.star}|${c.palace}`), ...claims.wrong],
  };
}

/** Tuân thủ yêu cầu viết (0–100): đủ mục, đúng độ dài, không có nội dung bị cấm. Đây không phải điểm văn phong. */
export function compliance(text: string, headings: string[], [min, max]: [number, number]) {
  if (languageProblem(text)) return { score: 0, issues: [languageProblem(text)!.reason] };
  const words = text.replace(/\[\[[^\]]*\]\]/g, '').split(/\s+/).filter(Boolean).length;
  const missing = headings.filter((h) => !new RegExp(`^##\\s*${escape(h)}`, 'im').test(text));
  const issues = [...missing.map((h) => `thiếu mục ${h}`), ...FORBIDDEN.filter(([p]) => p.test(text)).map(([, name]) => name)];
  if (words < min * 0.75) issues.push(`ngắn (${words} từ)`);
  if (words > max * 1.35) issues.push(`dài (${words} từ)`);
  return { score: clamp(100 - issues.length * 15), issues };
}

/** Tính nhất quán (0–100): các lần viết lại có dựa vào cùng những sao và cung hay không. */
export function consistency(chart: Chart, texts: string[]): number | null {
  if (texts.length < 2) return null;
  const sets = texts.map((t) => new Set(citationsIn(chart, t).filter((c) => c.branch !== null).map((c) => `${c.star.toLowerCase()}|${c.branch}`)));
  const scores: number[] = [];
  sets.forEach((a, i) => sets.slice(i + 1).forEach((b) => {
    const union = new Set([...a, ...b]).size;
    scores.push(union ? [...a].filter((x) => b.has(x)).length / union : 0);
  }));
  return 100 * scores.reduce((x, y) => x + y, 0) / scores.length;
}

/** Tốc độ (0–100): 100 khi chữ đầu tiên hiện trong 1 giây và viết từ 400 ký tự mỗi giây. */
export function speed(s: Sample) {
  const rate = s.text.length / Math.max(0.001, (s.totalMs - s.firstMs) / 1000);
  return clamp(50 * Math.min(1, 1000 / Math.max(1, s.firstMs)) + 50 * Math.min(1, rate / 400));
}

export const WEIGHTS = { vietnamese: 35, grounding: 35, consistency: 15, speed: 15 };

/** Chưa có người hoặc giám khảo chấm văn phong thì không có tổng điểm, thay vì đoán. */
export function total(s: { vietnamese: number | null; grounding: number; consistency: number | null; speed: number }): number | null {
  if (s.vietnamese === null || s.consistency === null) return null;
  return (s.vietnamese * WEIGHTS.vietnamese + s.grounding * WEIGHTS.grounding + s.consistency * WEIGHTS.consistency + s.speed * WEIGHTS.speed) / 100;
}
