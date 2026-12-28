import { natalStars } from './analysis';
import { citationsIn, type Citation } from './citations';
import { STATUS_LABEL } from './constants';
import type { Chart } from './types';

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Câu nói sao đóng ở một cung mà không dùng dạng căn cứ, ví dụ "Thiên Cơ tại cung Mệnh". Bỏ qua sao lưu, vì chúng đóng cung khác sao gốc. */
export function proseClaims(chart: Chart, text: string): { ok: number; wrong: string[] } {
  const stars = new Map<string, Set<string>>();
  for (const p of chart.palaces) {
    for (const s of natalStars(p)) {
      (stars.get(s.name) ?? stars.set(s.name, new Set()).get(s.name)!).add(p.name);
    }
  }
  if (stars.size === 0) return { ok: 0, wrong: [] };
  const names = [...stars.keys()].sort((a, b) => b.length - a.length).map(escape).join('|');
  const palaces = chart.palaces.map((p) => escape(p.name)).join('|');
  const pattern = new RegExp(
    `(?<!\\p{L}|L\\.|[Ll]ưu )(${names})(?: \\([^)]*\\))? (?:đóng |tọa |tọa thủ |thủ |nằm |cư )?(?:tại |ở )(?:cung )?(${palaces})(?!\\p{L})`,
    'gu',
  );
  const wrong: string[] = [];
  let ok = 0;
  for (const [all, star, palace] of text.replace(/\[\[[^\]]*\]\]/g, '').matchAll(pattern)) {
    if (stars.get(star)!.has(palace)) ok++;
    else wrong.push(all);
  }
  return { ok, wrong };
}

/** Câu gán độ sáng cho sao ("Cự Môn hãm địa") và câu nói Thân cư cung nào. */
export function detailClaims(chart: Chart, text: string): { ok: number; wrong: string[] } {
  const status = new Map<string, string>();
  for (const p of chart.palaces) {
    for (const s of natalStars(p)) {
      if (s.status) status.set(s.name, STATUS_LABEL[s.status].toLowerCase());
    }
  }
  const labels = [...new Set(Object.values(STATUS_LABEL))].map((l) => l.toLowerCase()).join('|');
  const palaces = chart.palaces.map((p) => escape(p.name)).join('|');
  const than = chart.palaces.find((p) => p.isThan)?.name;
  const plain = text.replace(/\*\*/g, '').replace(/\[\[[^\]]*\]\]/g, '');
  const wrong: string[] = [];
  let ok = 0;
  // Chỉ bắt "(Đắc)" hoặc "đắc địa" ngay sau tên sao, để không nhầm với từ thường như "bình".
  if (status.size > 0) {
    const names = [...status.keys()].sort((a, b) => b.length - a.length).map(escape).join('|');
    for (const m of plain.matchAll(new RegExp(`(?<!\\p{L})(${names}) (?:\\((${labels})\\)|(${labels}) địa)`, 'giu'))) {
      const [all, star] = m;
      const label = m[2] ?? m[3];
      const real = [...status].find(([n]) => n.toLowerCase() === star.toLowerCase())![1];
      if (real === label.toLowerCase()) ok++;
      else wrong.push(`${all} (đúng: ${real})`);
    }
  }
  if (than && palaces) {
    for (const [all, palace] of plain.matchAll(new RegExp(`Thân cư (?:tại |ở |vào )?(?:cung )?(${palaces})(?!\\p{L})`, 'gu'))) {
      if (palace === than) ok++;
      else wrong.push(`${all} (đúng: ${than})`);
    }
  }
  return { ok, wrong };
}

export interface ReadingGroundingReport {
  valid: boolean;
  citations: { total: number; verified: number; wrong: Citation[] };
  prose: { ok: number; wrong: string[] };
  details: { ok: number; wrong: string[] };
  issues: string[];
}

/** Kiểm tra toàn diện căn cứ [[Sao|Cung]], câu nêu vị trí sao, độ sáng sao và cung Thân. */
export function verifyReadingGrounding(chart: Chart, text: string): ReadingGroundingReport {
  const allCitations = citationsIn(chart, text);
  const wrongCitations = allCitations.filter((c) => c.branch === null);
  const prose = proseClaims(chart, text);
  const details = detailClaims(chart, text);

  const issues: string[] = [
    ...wrongCitations.map((c) => `Căn cứ sai: [[${c.star}|${c.palace}]] không khớp lá số.`),
    ...prose.wrong.map((w) => `Vị trí sao sai: ${w}.`),
    ...details.wrong.map((w) => `Chi tiết sao/Thân sai: ${w}.`),
  ];

  return {
    valid: issues.length === 0,
    citations: {
      total: allCitations.length,
      verified: allCitations.length - wrongCitations.length,
      wrong: wrongCitations,
    },
    prose,
    details,
    issues,
  };
}
