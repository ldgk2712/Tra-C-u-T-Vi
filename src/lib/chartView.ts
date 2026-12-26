/**
 * Hàm đọc và trình bày dữ liệu lá số. Không tính lại sao hay đại vận:
 * mọi giá trị đều lấy từ kết quả của `chartGenerator`.
 */
import type { CentralInfo, Element, Palace, Star } from '../data/mockData';

export interface ChartData {
  palaces: Palace[];
  centralInfo: CentralInfo;
}

/** 12 cung theo chiều địa chi, bắt đầu từ Tý. */
export const BRANCHES = [
  { id: 'ty_bottom', name: 'Tý', row: 4, col: 3 },
  { id: 'suu', name: 'Sửu', row: 4, col: 2 },
  { id: 'dan', name: 'Dần', row: 4, col: 1 },
  { id: 'mao', name: 'Mão', row: 3, col: 1 },
  { id: 'thin', name: 'Thìn', row: 2, col: 1 },
  { id: 'ty', name: 'Tỵ', row: 1, col: 1 },
  { id: 'ngo', name: 'Ngọ', row: 1, col: 2 },
  { id: 'mui', name: 'Mùi', row: 1, col: 3 },
  { id: 'than', name: 'Thân', row: 1, col: 4 },
  { id: 'dau', name: 'Dậu', row: 2, col: 4 },
  { id: 'tuat', name: 'Tuất', row: 3, col: 4 },
  { id: 'hoi', name: 'Hợi', row: 4, col: 4 },
] as const;

/** Điểm chạm của mỗi cung trên viền Thiên Bàn (toạ độ 0–100). */
export const ANCHORS: Record<string, [number, number]> = {
  ty: [0, 0], ngo: [25, 0], mui: [75, 0], than: [100, 0],
  dau: [100, 25], tuat: [100, 75], hoi: [100, 100],
  ty_bottom: [75, 100], suu: [25, 100], dan: [0, 100],
  mao: [0, 75], thin: [0, 25],
};

export const branchIndex = (id: string) => BRANCHES.findIndex((b) => b.id === id);
export const branchName = (id: string) => BRANCHES[branchIndex(id)]?.name ?? '';

const at = (index: number) => BRANCHES[((index % 12) + 12) % 12].id;

/** Tam hợp: hai cung cách 4 chi. Xung chiếu: cung đối diện, cách 6 chi. */
export function getRelations(id: string) {
  const i = branchIndex(id);
  return { tamHop: [at(i + 4), at(i + 8)], xungChieu: at(i + 6) };
}

const CAN = ['Canh', 'Tân', 'Nhâm', 'Quý', 'Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ'];
const CHI = ['Thân', 'Dậu', 'Tuất', 'Hợi', 'Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi'];
export const yearCanChi = (year: number) => `${CAN[year % 10]} ${CHI[year % 12]}`;
export const yearBranchId = (year: number) => BRANCHES.find((b) => b.name === CHI[year % 12])!.id;

export const titleCase = (text: string) =>
  text.toLocaleLowerCase('vi').split(' ').map((w) => w.charAt(0).toLocaleUpperCase('vi') + w.slice(1)).join(' ');

/** Thư viện trả về vài cách viết cũ (Tí, Tị, Kỹ, Quí, Sữu); thống nhất khi hiển thị. */
const SPELLING: Record<string, string> = { Tí: 'Tý', Tị: 'Tỵ', Kỹ: 'Kỷ', Quí: 'Quý', Sữu: 'Sửu', Bình: 'Bính' };
export const formatCanChi = (canChi: string) =>
  canChi.split(/[.\s]+/).filter(Boolean).map((w) => SPELLING[w] ?? w).join(' ');

export function palaceName(palace: Palace) {
  const name = titleCase(palace.name);
  return name === 'Di' ? 'Thiên Di' : name;
}

export const STATUS: Record<string, string> = { M: 'Miếu', V: 'Vượng', Đ: 'Đắc', B: 'Bình', H: 'Hãm' };
export const ELEMENT_NAME: Record<Element, string> = { kim: 'Kim', moc: 'Mộc', thuy: 'Thủy', hoa: 'Hỏa', tho: 'Thổ' };
export const ELEMENT_TEXT: Record<Element, string> = {
  kim: 'text-kim', moc: 'text-moc', thuy: 'text-thuy', hoa: 'text-hoa', tho: 'text-tho',
};

export function parseStar(star: Star) {
  const match = star.name.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  const name = star.name.startsWith('L.') ? star.name : titleCase(match ? match[1] : star.name);
  const code = match?.[2] ?? '';
  return { name, code, status: STATUS[code] ?? '', element: star.element };
}

export const isTransform = (name: string) => /^Hóa (Lộc|Quyền|Khoa|Kỵ)$/.test(name);

export const startAge = (palace: Palace) => parseInt(palace.age, 10);
export const ageRange = (palace: Palace) => {
  const start = startAge(palace);
  return Number.isNaN(start) ? palace.age : `${start}–${start + 9}`;
};

/** Dạng đọc thành câu: "16 đến 25". */
export const ageText = (palace: Palace) => ageRange(palace).replace('–', ' đến ');

export interface Decade {
  palace: Palace;
  start: number;
  fromYear: number;
  current: boolean;
  past: boolean;
}

/** Sắp 12 đại vận theo tuổi đã an sẵn trên lá số. */
export function getDecades({ palaces, centralInfo }: ChartData): Decade[] {
  const age = parseInt(centralInfo.age, 10);
  const birth = parseInt(centralInfo.viewYear, 10) - age;
  return palaces
    .map((palace) => {
      const start = startAge(palace);
      return { palace, start, fromYear: birth + start, current: age >= start && age < start + 10, past: age >= start + 10 };
    })
    .sort((a, b) => a.start - b.start);
}

export const findPalace = (palaces: Palace[], name: string) => palaces.find((p) => palaceName(p) === name);

export function mainStarText(palace: Palace) {
  return palace.mainStars.length ? palace.mainStars.map((s) => parseStar(s).name).join(', ') : 'Vô chính diệu';
}

/** `lunarDayCanChi` có dạng "(5) Giáp Tuất": số trong ngoặc là ngày hoặc tháng âm. */
export function splitLunar(value: string) {
  const match = value.match(/^\((\d+)\)\s*(.*)$/);
  return match ? { number: match[1], canChi: match[2].trim() } : { number: '', canChi: value.trim() };
}

/** "13h - 14h59" thành "13–15 giờ", cùng cách ghi với form. */
function hourRange(text: string) {
  const match = text.match(/^(\d+)h\d*\s*-\s*(\d+)h59$/);
  return match ? `${match[1]}–${Number(match[2]) + 1} giờ` : text;
}

export function birthSummary(info: CentralInfo) {
  const day = splitLunar(info.lunarDayCanChi);
  const month = splitLunar(info.lunarMonthCanChi);
  return {
    solar: `${info.lunarDay}/${info.lunarMonth}/${info.birthYear}`,
    lunar: day.number && month.number ? `${day.number}/${month.number} năm ${info.birthYearCanChi}` : `Năm ${info.birthYearCanChi}`,
    hour: hourRange(info.birthHour),
    hourBranch: formatCanChi(info.birthHourCanChi).split(' ').pop() ?? '',
  };
}

export const elementOf = (text: string): Element | null => {
  const t = text.toLocaleLowerCase('vi');
  // "Kim bạch kim", "Sa trung kim": hành nằm ở chữ cuối của nạp âm, chữ đầu của Cục.
  const words = t.split(' ');
  const map: Record<string, Element> = { kim: 'kim', mộc: 'moc', thủy: 'thuy', hỏa: 'hoa', thổ: 'tho' };
  return map[words[words.length - 1]] ?? map[words[0]] ?? null;
};
