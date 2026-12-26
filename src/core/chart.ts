import { generateLaSo } from 'tuvi-neo';
import { getDayCanChi, getLunarDate, getYearCanChi } from '@dqcai/vn-lunar';
import { annualStars } from './annualStars';
import { BRANCHES, hourCanChi, lunarMonthCanChi, normalizeCanChi, palaceStem, parseCanChi } from './canChi';
import { MAX_YEAR, MIN_YEAR, PALACE_IDS, hourOf } from './constants';
import { cucMenhRelation, elementInText, napAm } from './napAm';
import type { BirthInput, Chart, Element, Palace, Star, StarStatus } from './types';

/** Lỗi có thông điệp hiển thị được cho người dùng. Không bao giờ thay bằng lá số khác. */
export class ChartError extends Error {}

const ELEMENT_BY_NUMBER: Record<number, Element> = { 1: 'kim', 2: 'thuy', 3: 'moc', 4: 'hoa', 5: 'tho' };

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

function placeAnnualStars(palaces: Palace[], viewYearCanChi: string): Palace[] {
  const { stem, branch } = parseCanChi(viewYearCanChi);
  const placed = annualStars(stem, branch);
  return palaces.map((p) => ({ ...p, annualStars: placed.filter((s) => s.branch === p.branch).map((s) => s.star) }));
}

export function generateChart(input: BirthInput): Chart {
  const { year, month, day } = parseDate(input.dob);
  const hour = hourOf(input.hour);
  if (!hour) throw new ChartError('Vui lòng chọn giờ sinh.');
  if (input.gender !== 'Nam giới' && input.gender !== 'Nữ giới') throw new ChartError('Vui lòng chọn giới tính.');
  assertViewYear(input.viewYear);

  const male = input.gender === 'Nam giới';
  const name = input.name.trim() || 'Chưa đặt tên';
  const laso = generateLaSo({
    name,
    gender: male ? 'male' : 'female',
    birth: { isLunar: false, year, month, day, hour: hour.hour, minute: 0 },
  });
  const { Info: raw, Cac_cung: rawPalaces } = laso;

  const yearCanChi = normalizeCanChi(raw.Nam);
  const { stem: yearStem } = parseCanChi(yearCanChi);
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
    goodStars: p.Saotot.map(toStar),
    badStars: p.Saoxau.map(toStar),
    annualStars: [],
    tieuHan: BRANCHES[tieuHan[branch]],
    trangSinh: titleCase(p.TrangSinh),
    isThan: p.Than === 1,
    isTuan: p.Tuan === 1,
    isTriet: p.Triet === 1,
  }));

  const lunar = getLunarDate(day, month, year);
  const dayCanChi = normalizeCanChi(getDayCanChi(lunar.jd));
  const viewYearCanChi = normalizeCanChi(getYearCanChi(input.viewYear));
  const menh = napAm(yearCanChi);
  const menhElement = elementInText(menh);
  const cucElement = elementInText(raw.Cuc);
  const yearIsYang = raw.AmDuong.startsWith('Dương');

  return {
    palaces: placeAnnualStars(palaces, viewYearCanChi),
    info: {
      name,
      gender: input.gender,
      hour: input.hour,
      solar: { day, month, year },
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
      menhChu: titleCase(raw.ChuMenh),
      thanChu: titleCase(raw.ChuThan),
    },
  };
}

function assertViewYear(year: number) {
  if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR + 100) throw new ChartError('Năm xem chưa hợp lệ.');
}

/** Đổi năm xem: chỉ sao lưu, can chi năm xem và tuổi âm thay đổi. */
export function withViewYear(chart: Chart, viewYear: number): Chart {
  assertViewYear(viewYear);
  const viewYearCanChi = normalizeCanChi(getYearCanChi(viewYear));
  return {
    palaces: placeAnnualStars(chart.palaces, viewYearCanChi),
    info: { ...chart.info, viewYear, viewYearCanChi, age: viewYear - chart.info.lunar.year + 1 },
  };
}
