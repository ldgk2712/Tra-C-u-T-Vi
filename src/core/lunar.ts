import { getLunarDate, getSolarDate, getYearInfo } from '@dqcai/vn-lunar';
import type { CalendarDate } from './types';

export const toLunar = (d: CalendarDate) => {
  const { day, month, year, leap } = getLunarDate(d.day, d.month, d.year);
  return { day, month, year, leap };
};

/** Tháng nhuận của một năm âm lịch, hoặc null. */
export const leapMonthOf = (year: number): number | null => getYearInfo(year).find((m) => m.leap)?.month ?? null;

/** Trả về null nếu ngày âm lịch đó không tồn tại (tháng thiếu, không nhuận…). */
export function toSolar(lunar: CalendarDate, leap: boolean): CalendarDate | null {
  if (leap && leapMonthOf(lunar.year) !== lunar.month) return null;
  const { day, month, year } = getSolarDate(lunar.day, lunar.month, lunar.year, leap);
  const back = toLunar({ day, month, year });
  const same = back.day === lunar.day && back.month === lunar.month && back.year === lunar.year && back.leap === leap;
  return same ? { day, month, year } : null;
}

export const toIso = ({ day, month, year }: CalendarDate) =>
  `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
export const formatDate = ({ day, month, year }: CalendarDate) =>
  `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
