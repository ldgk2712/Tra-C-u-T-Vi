import { getLunarDate, getSolarDate, getYearInfo } from '@dqcai/vn-lunar';
import { ChartError } from './errors';
import type { CalendarDate } from './types';

/** Miền năm hợp lệ của @dqcai/vn-lunar (TK13–TK18 có 225 mục hex cụt ở giai đoạn 1200–1799). */
export const MIN_LUNAR_YEAR = 1800;
export const MAX_LUNAR_YEAR = 2199;

function assertLunarYear(year: number): void {
  if (!Number.isInteger(year) || year < MIN_LUNAR_YEAR || year > MAX_LUNAR_YEAR) {
    throw new ChartError(`Năm cần nằm trong khoảng ${MIN_LUNAR_YEAR} – ${MAX_LUNAR_YEAR}.`);
  }
}

function assertSolarDate(d: CalendarDate): void {
  assertLunarYear(d.year);
  if (!Number.isInteger(d.month) || d.month < 1 || d.month > 12 || !Number.isInteger(d.day) || d.day < 1 || d.day > 31) {
    throw new ChartError(`Ngày dương lịch không hợp lệ (${d.day}/${d.month}/${d.year}).`);
  }
  const probe = new Date(Date.UTC(d.year, d.month - 1, d.day));
  if (probe.getUTCFullYear() !== d.year || probe.getUTCMonth() !== d.month - 1 || probe.getUTCDate() !== d.day) {
    throw new ChartError(`Tháng ${d.month}/${d.year} không có ngày ${d.day}.`);
  }
}

export const toLunar = (d: CalendarDate) => {
  assertSolarDate(d);
  const { day, month, year, leap } = getLunarDate(d.day, d.month, d.year);
  return { day, month, year, leap };
};

/** Tháng nhuận của một năm âm lịch, hoặc null. */
export const leapMonthOf = (year: number): number | null => {
  assertLunarYear(year);
  return getYearInfo(year).find((m) => m.leap)?.month ?? null;
};

/** Trả về null nếu ngày âm lịch đó không tồn tại (tháng thiếu, không nhuận…). */
export function toSolar(lunar: CalendarDate, leap: boolean): CalendarDate | null {
  assertLunarYear(lunar.year);
  if (!Number.isInteger(lunar.month) || lunar.month < 1 || lunar.month > 12) return null;
  if (!Number.isInteger(lunar.day) || lunar.day < 1 || lunar.day > 30) return null;
  if (leap && leapMonthOf(lunar.year) !== lunar.month) return null;
  const { day, month, year } = getSolarDate(lunar.day, lunar.month, lunar.year, leap);
  if (year < 1 || year > MAX_LUNAR_YEAR || year < MIN_LUNAR_YEAR) return null;
  const back = toLunar({ day, month, year });
  const same = back.day === lunar.day && back.month === lunar.month && back.year === lunar.year && back.leap === leap;
  return same ? { day, month, year } : null;
}

export const toIso = ({ day, month, year }: CalendarDate) =>
  `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
export const formatDate = ({ day, month, year }: CalendarDate) =>
  `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
