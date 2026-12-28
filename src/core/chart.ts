import { generateLaSo } from 'tuvi-neo';
import { getDayCanChi, getLunarDate, getYearCanChi } from '@dqcai/vn-lunar';
import { annualStars } from './annualStars';
import { toAstronomicalLunarUtc7 } from './astronomicalLunar';
import { BRANCHES, hourCanChi, lunarMonthCanChi, normalizeCanChi, palaceStem, parseCanChi } from './canChi';
import { MAX_YEAR, MIN_YEAR, PALACE_IDS, hourOf } from './constants';
import { ChartError } from './errors';
import { MAX_LUNAR_YEAR, MIN_LUNAR_YEAR } from './lunar';
import { cucMenhRelation, elementInText, napAm } from './napAm';
import { DEFAULT_RULE_OPTIONS, type ChartRuleOptions } from './rules';
import type { BirthInput, Chart, Element, Palace, Star, StarStatus } from './types';

export { ChartError } from './errors';

const ELEMENT_BY_NUMBER: Record<number, Element> = { 1: 'kim', 2: 'thuy', 3: 'moc', 4: 'hoa', 5: 'tho' };
const DA_LA_DAC_BRANCHES = [1, 4, 7, 10];
const MENH_CHU_BY_BRANCH_KHUC = [
  'Tham Lang',
  'Cự Môn',
  'Lộc Tồn',
  'Văn Khúc',
  'Liêm Trinh',
  'Vũ Khúc',
  'Phá Quân',
  'Vũ Khúc',
  'Liêm Trinh',
  'Văn Khúc',
  'Lộc Tồn',
  'Cự Môn',
] as const;

const titleCase = (text: string) =>
  text
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ')
    .replace(/Hỉ/g, 'Hỷ');

interface RawStar { Name: string; Status: string; NguHanh: number }

function toStar(raw: RawStar): Star {
  const element = ELEMENT_BY_NUMBER[raw.NguHanh];
  if (!element) throw new Error(`Sao ${raw.Name} không có ngũ hành`);
  return {
    name: titleCase(raw.Name),
    element,
    status: raw.Status && raw.Status !== 'N' ? (raw.Status as StarStatus) : null,
  };
}

export function parseDate(dob: string): { year: number; month: number; day: number } {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(dob);
  // Một số hồ sơ cũ lưu dạng DD/MM/YYYY.
  const vn = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dob);
  const parts = iso ? [iso[1], iso[2], iso[3]] : vn ? [vn[3], vn[2], vn[1]] : null;
  if (!parts) throw new ChartError('Ngày sinh chưa hợp lệ.');
  const [year, month, day] = parts.map(Number);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    throw new ChartError(`Tháng ${month}/${year} không có ngày ${day}.`);
  }
  if (year < MIN_YEAR || year > MAX_YEAR) {
    throw new ChartError(`Năm sinh cần nằm trong khoảng ${MIN_YEAR} – ${MAX_YEAR}.`);
  }
  return { year, month, day };
}

/**
 * Đại Vận: năm khởi bằng số Cục, mỗi cung 10 năm, khởi từ Mệnh.
 * Dương Nam, Âm Nữ đi thuận; Âm Nam, Dương Nữ đi nghịch.
 * Đây là nơi duy nhất tính Đại Vận; giao diện chỉ đọc `palace.daiVanStart`.
 */
function daiVanStarts(cucNumber: number, yearStem: number, male: boolean, menhBranch: number): number[] {
  const step = male === (yearStem % 2 === 0) ? 1 : -1;
  const starts = new Array<number>(12);
  for (let i = 0; i < 12; i++) starts[(menhBranch + step * i + 12) % 12] = cucNumber + i * 10;
  return starts;
}

function fixDaLaBrightness(star: Star, branch: number): Star {
  if (star.name !== 'Đà La') return star;
  return { ...star, status: DA_LA_DAC_BRANCHES.includes(branch) ? 'Đ' : 'H' };
}

function relocateGoodStar(palaces: Palace[], starName: string, fromBranch: number, toBranch: number, fallback?: Star): void {
  const idx = palaces[fromBranch].goodStars.findIndex((s) => s.name === starName);
  if (idx !== -1) {
    const [star] = palaces[fromBranch].goodStars.splice(idx, 1);
    if (!palaces[toBranch].goodStars.some((s) => s.name === starName)) {
      palaces[toBranch].goodStars.push(star);
    }
    return;
  }
  if (fallback && !palaces[toBranch].goodStars.some((s) => s.name === starName)) {
    palaces[toBranch].goodStars.push(fallback);
  }
}

function placeAnnualStars(
  palaces: Palace[],
  viewYearCanChi: string,
  khoiVietCanh?: 'suu_mui' | 'ngo_dan',
): Palace[] {
  const { stem, branch } = parseCanChi(viewYearCanChi);
  const placed = annualStars(stem, branch, khoiVietCanh ? { khoiVietCanh } : undefined);
  return palaces.map((p) => ({ ...p, annualStars: placed.filter((s) => s.branch === p.branch).map((s) => s.star) }));
}

export function generateChartWithRules(input: BirthInput, options: ChartRuleOptions = {}): Chart {
  const { year, month, day } = parseDate(input.dob);
  const hour = hourOf(input.hour);
  if (!hour) throw new ChartError('Vui lòng chọn giờ sinh.');
  if (input.gender !== 'Nam giới' && input.gender !== 'Nữ giới') throw new ChartError('Vui lòng chọn giới tính.');
  assertViewYear(input.viewYear);

  const resolved = { ...DEFAULT_RULE_OPTIONS, ...options };
  let effYear = year;
  let effMonth = month;
  let effDay = day;
  if (resolved.lateZi === 'next_day' && options.birthHour24 === 23 && input.hour === 'ty') {
    const next = new Date(Date.UTC(year, month - 1, day + 1));
    effYear = next.getUTCFullYear();
    effMonth = next.getUTCMonth() + 1;
    effDay = next.getUTCDate();
    if (effYear < MIN_LUNAR_YEAR || effYear > MAX_LUNAR_YEAR) {
      throw new ChartError(`Năm cần nằm trong khoảng ${MIN_LUNAR_YEAR} – ${MAX_LUNAR_YEAR}.`);
    }
  }

  const lunar =
    resolved.calendarSource === 'astronomical_utc7'
      ? toAstronomicalLunarUtc7({ day: effDay, month: effMonth, year: effYear })
      : getLunarDate(effDay, effMonth, effYear);
  const splitLeap = resolved.leapMonthPolicy === 'split_15' && lunar.leap && lunar.day > 15;
  const effectiveMonth = splitLeap ? (lunar.month % 12) + 1 : lunar.month;
  const useLunarInput = splitLeap || resolved.calendarSource === 'astronomical_utc7';

  const male = input.gender === 'Nam giới';
  const name = input.name.trim() || 'Chưa đặt tên';
  // hour.hour cho giờ Tý là 0 nên tuvi-neo không tự cộng thêm ngày khi lateZi = 'next_day'.
  const laso = generateLaSo({
    name,
    gender: male ? 'male' : 'female',
    birth: useLunarInput
      ? { isLunar: true, year: lunar.year, month: effectiveMonth, day: lunar.day, hour: hour.hour, minute: 0 }
      : { isLunar: false, year: effYear, month: effMonth, day: effDay, hour: hour.hour, minute: 0 },
  });
  const { Info: raw, Cac_cung: rawPalaces } = laso;

  const yearCanChi = normalizeCanChi(raw.Nam);
  const { stem: yearStem, branch: yearBranch } = parseCanChi(yearCanChi);
  const menhBranch = rawPalaces.findIndex((p) => p.Name === 'Mệnh');
  const starts = daiVanStarts(raw.CucNH, yearStem, male, menhBranch);
  // Thư viện tính sẵn Tiểu Hạn nhưng không đưa vào phần JSON (trường TieuHan ở đó chỉ là địa chi của cung).
  const tieuHan = laso.getRawData().cungSaos.map((stars) => stars.find((s) => s.type === 'V')!.id - 1);

  const palaces: Palace[] = rawPalaces.map((p, branch) => ({
    branch,
    id: PALACE_IDS[branch],
    stem: palaceStem(yearStem, branch),
    name: p.Name === 'Di' ? 'Thiên Di' : titleCase(p.Name),
    daiVanStart: starts[branch],
    mainStars: p.ChinhTinh.map(toStar),
    goodStars: p.Saotot.map((s) => fixDaLaBrightness(toStar(s), branch)),
    badStars: p.Saoxau.map((s) => fixDaLaBrightness(toStar(s), branch)),
    annualStars: [],
    tieuHan: BRANCHES[tieuHan[branch]],
    trangSinh: titleCase(p.TrangSinh),
    isThan: p.Than === 1,
    isTuan: p.Tuan === 1,
    isTriet: p.Triet === 1,
  }));

  // Bugfix v2.1.0: tuvi-neo đặt Lưu Niên Văn Tinh can Nhâm tại Dậu (9) thay vì Dần (2) theo Lộc Tồn + 3.
  if (yearStem === 8) {
    relocateGoodStar(palaces, 'Văn Tinh', 9, 2, { name: 'Văn Tinh', element: 'hoa', status: null });
  }

  // Tùy chọn trường phái Khôi/Việt can Canh: mặc định bản mệnh giữ Ngọ/Dần, chỉ đổi khi chọn 'suu_mui'.
  if (resolved.khoiVietCanh === 'suu_mui' && yearStem === 6) {
    relocateGoodStar(palaces, 'Thiên Khôi', 6, 1);
    relocateGoodStar(palaces, 'Thiên Việt', 2, 7);
  }

  const dayCanChi = normalizeCanChi(getDayCanChi(lunar.jd));
  const viewYearCanChi = normalizeCanChi(getYearCanChi(input.viewYear));
  const annualKhoiViet: 'suu_mui' | 'ngo_dan' =
    resolved.khoiVietCanh === 'ngo_dan' ? 'ngo_dan' : 'suu_mui';
  const menh = napAm(yearCanChi);
  const menhElement = elementInText(menh);
  const cucElement = elementInText(raw.Cuc);
  const yearIsYang = raw.AmDuong.startsWith('Dương');

  return {
    palaces: placeAnnualStars(palaces, viewYearCanChi, annualKhoiViet),
    info: {
      name,
      gender: input.gender,
      hour: input.hour,
      solar: { day: effDay, month: effMonth, year: effYear },
      lunar: { day: lunar.day, month: lunar.month, year: lunar.year, leap: lunar.leap },
      yearCanChi,
      monthCanChi: lunarMonthCanChi(yearStem, raw.Thang),
      dayCanChi,
      hourCanChi: hourCanChi(parseCanChi(dayCanChi).stem, BRANCHES.indexOf(hour.branch as (typeof BRANCHES)[number])),
      viewYear: input.viewYear,
      viewYearCanChi,
      age: input.viewYear - lunar.year + 1,
      amDuong: raw.AmDuong,
      amDuongLy: yearIsYang === (menhBranch % 2 === 0) ? 'Âm dương thuận lý' : 'Âm dương nghịch lý',
      menh,
      menhElement,
      cuc: titleCase(raw.Cuc),
      cucNumber: raw.CucNH,
      cucElement,
      cucMenhRelation: cucMenhRelation(cucElement, menhElement),
      menhChu:
        resolved.menhChuMode === 'year_branch_khuc'
          ? MENH_CHU_BY_BRANCH_KHUC[yearBranch]
          : resolved.menhChuMode === 'menh_branch_khuc'
            ? MENH_CHU_BY_BRANCH_KHUC[menhBranch]
            : titleCase(raw.ChuMenh),
      thanChu:
        resolved.thanChuMode === 'ty_linh' && yearBranch === 0
          ? 'Linh Tinh'
          : titleCase(raw.ChuThan),
    },
  };
}

export function generateChart(input: BirthInput): Chart {
  return generateChartWithRules(input);
}

function assertViewYear(year: number) {
  if (!Number.isInteger(year) || year < MIN_YEAR - 1 || year > MAX_YEAR + 120) {
    throw new ChartError('Năm xem chưa hợp lệ.');
  }
}

/** Đổi năm xem: chỉ sao lưu, can chi năm xem và tuổi âm thay đổi. */
export function withViewYear(
  chart: Chart,
  viewYear: number,
  options?: { khoiVietCanh?: 'suu_mui' | 'ngo_dan' },
): Chart {
  assertViewYear(viewYear);
  const viewYearCanChi = normalizeCanChi(getYearCanChi(viewYear));
  return {
    palaces: placeAnnualStars(chart.palaces, viewYearCanChi, options?.khoiVietCanh),
    info: { ...chart.info, viewYear, viewYearCanChi, age: viewYear - chart.info.lunar.year + 1 },
  };
}
