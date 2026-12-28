import { ChartError } from './errors';
import type { CalendarDate } from './types';

const MIN_ASTRO_YEAR = 1800;
const MAX_ASTRO_YEAR = 2199;
const SYNODIC_MONTH = 29.530588861;
const NEW_MOON_EPOCH_2000_JD = 2451550.09766;
const DEG_TO_RAD = Math.PI / 180;
const VN_UTC_OFFSET = 7;

export interface AstronomicalLunarDate {
  day: number;
  month: number;
  year: number;
  leap: boolean;
  jd: number;
}

const floor = Math.floor;

function jdFromGregorian(day: number, month: number, year: number): number {
  const a = floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  let jd = day + floor((153 * m + 2) / 5) + 365 * y + floor(y / 4) - floor(y / 100) + floor(y / 400) - 32045;
  if (jd < 2299161) {
    jd = day + floor((153 * m + 2) / 5) + 365 * y + floor(y / 4) - 32083;
  }
  return jd;
}

/** NASA Espenak & Meeus (2006) ΔT = TT − UT (giây) cho giai đoạn 1800–2199. */
function deltaTSeconds(y: number): number {
  if (y < 1860) {
    const u = y - 1800;
    return (
      13.72 -
      0.332447 * u +
      0.0068612 * u * u +
      0.0041116 * u * u * u -
      0.00037436 * u * u * u * u +
      0.0000121272 * u * u * u * u * u -
      0.0000001699 * u * u * u * u * u * u +
      0.000000000875 * u * u * u * u * u * u * u
    );
  }
  if (y < 1900) {
    const u = y - 1860;
    return (
      7.62 +
      0.5737 * u -
      0.251754 * u * u +
      0.01680668 * u * u * u -
      0.0004473624 * u * u * u * u +
      (u * u * u * u * u) / 233174
    );
  }
  if (y < 1920) {
    const u = (y - 1900) / 100;
    return -2.79 + 149.4119 * u - 59.8939 * u * u + 54.178 * u * u * u;
  }
  if (y < 1941) {
    const u = y - 1920;
    return 21.2 + 0.84493 * u - 0.0761 * u * u + 0.0020936 * u * u * u;
  }
  if (y < 1961) {
    const u = y - 1950;
    return 29.07 + 0.407 * u - (u * u) / 233 + (u * u * u) / 2547;
  }
  if (y < 1986) {
    const u = y - 1975;
    return 45.45 + 1.067 * u - (u * u) / 260 - (u * u * u) / 718;
  }
  if (y < 2005) {
    const u = y - 2000;
    return (
      63.86 +
      0.3345 * u -
      0.060374 * u * u +
      0.0017275 * u * u * u +
      0.000651814 * u * u * u * u +
      0.00002373599 * u * u * u * u * u
    );
  }
  if (y < 2050) {
    const u = y - 2000;
    return 62.92 + 0.32217 * u + 0.005589 * u * u;
  }
  const u = (y - 1820) / 100;
  return -20 + 32 * u * u - 0.5628 * (2150 - y);
}

/**
 * Thời điểm Sóc (New Moon) thứ `k` kể từ J2000.0 (2000-01-06) tính theo UT,
 * áp dụng đầy đủ 25 số hạng tuần hoàn + 14 số hạng hành tinh (Jean Meeus Ch. 49).
 */
function newMoonUt(k: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;

  let JDE =
    NEW_MOON_EPOCH_2000_JD +
    SYNODIC_MONTH * k +
    0.00015437 * T2 -
    0.00000015 * T3 +
    0.00000000073 * T4;
  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  const M = (2.5534 + 29.1053567 * k - 0.0000014 * T2 - 0.00000011 * T3) * DEG_TO_RAD;
  const Mp = (201.5643 + 385.81693528 * k + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4) * DEG_TO_RAD;
  const F = (160.7108 + 390.67050284 * k - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4) * DEG_TO_RAD;
  const Om = (124.7746 - 1.56375588 * k + 0.0020672 * T2 + 0.00000215 * T3) * DEG_TO_RAD;

  JDE +=
    -0.4072 * Math.sin(Mp) +
    0.17241 * E * Math.sin(M) +
    0.01608 * Math.sin(2 * Mp) +
    0.01039 * Math.sin(2 * F) +
    0.00739 * E * Math.sin(Mp - M) -
    0.00514 * E * Math.sin(Mp + M) +
    0.00208 * E * E * Math.sin(2 * M) -
    0.00111 * Math.sin(Mp - 2 * F) -
    0.00057 * Math.sin(Mp + 2 * F) +
    0.00056 * E * Math.sin(2 * Mp + M) -
    0.00042 * Math.sin(3 * Mp) +
    0.00042 * E * Math.sin(M + 2 * F) +
    0.00038 * E * Math.sin(M - 2 * F) -
    0.00024 * E * Math.sin(2 * Mp - M) -
    0.00017 * Math.sin(Om) -
    0.00007 * Math.sin(Mp + 2 * M) +
    0.00004 * Math.sin(2 * Mp - 2 * F) +
    0.00004 * Math.sin(3 * M) +
    0.00003 * Math.sin(Mp + M - 2 * F) +
    0.00003 * Math.sin(2 * Mp + 2 * F) -
    0.00003 * Math.sin(Mp + M + 2 * F) +
    0.00003 * Math.sin(Mp - M + 2 * F) -
    0.00002 * Math.sin(Mp - M - 2 * F) -
    0.00002 * Math.sin(3 * Mp + M) +
    0.00002 * Math.sin(4 * Mp);

  const A: readonly number[] = [
    299.77 + 0.107408 * k - 0.009173 * T2,
    251.88 + 0.016321 * k,
    251.83 + 26.651886 * k,
    349.42 + 36.412478 * k,
    84.66 + 18.206239 * k,
    141.74 + 53.303771 * k,
    207.14 + 2.453732 * k,
    154.84 + 7.30686 * k,
    34.52 + 27.261239 * k,
    207.19 + 0.121824 * k,
    291.34 + 1.844379 * k,
    161.72 + 24.198154 * k,
    239.56 + 25.513099 * k,
    331.55 + 3.592518 * k,
  ];
  const C: readonly number[] = [325, 165, 164, 126, 110, 62, 60, 56, 47, 42, 40, 37, 35, 23];
  for (let i = 0; i < 14; i++) {
    JDE += C[i] * 1e-6 * Math.sin(A[i] * DEG_TO_RAD);
  }

  return JDE - deltaTSeconds(2000 + k / 12.3685) / 86400;
}

function getNewMoonDay(k: number, timeZone: number): number {
  return floor(newMoonUt(k) + 0.5 + timeZone / 24);
}

function sunLongitudeSector(jdn: number, timeZone: number): number {
  const jd = jdn - 0.5 - timeZone / 24;
  const T = (jd - 2451545.0) / 36525;
  const T2 = T * T;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  const DL =
    (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(DEG_TO_RAD * M) +
    (0.019993 - 0.000101 * T) * Math.sin(DEG_TO_RAD * 2 * M) +
    0.00029 * Math.sin(DEG_TO_RAD * 3 * M);
  let L = (L0 + DL) * DEG_TO_RAD;
  L -= Math.PI * 2 * floor(L / (Math.PI * 2));
  return floor((L / Math.PI) * 6);
}

function getLunarMonth11(year: number, timeZone: number): number {
  const off = jdFromGregorian(31, 12, year) - NEW_MOON_EPOCH_2000_JD;
  let k = floor(off / SYNODIC_MONTH);
  let nm = getNewMoonDay(k, timeZone);
  while (nm > jdFromGregorian(31, 12, year)) {
    k -= 1;
    nm = getNewMoonDay(k, timeZone);
  }
  if (sunLongitudeSector(nm, timeZone) >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

function getLeapMonthOffset(a11: number, timeZone: number): number {
  const k = floor((a11 - NEW_MOON_EPOCH_2000_JD) / SYNODIC_MONTH + 0.5);
  let last = 0;
  let i = 1;
  let arc = sunLongitudeSector(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i += 1;
    arc = sunLongitudeSector(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

/**
 * Đổi ngày dương lịch sang âm lịch Việt Nam thuần thiên văn (UTC+7, kinh tuyến 105°Đ)
 * bằng công thức Jean Meeus Ch. 49 + NASA ΔT, không dùng bảng tra tĩnh.
 */
export function toAstronomicalLunarUtc7(solar: CalendarDate): AstronomicalLunarDate {
  const { day, month, year } = solar;
  if (!Number.isInteger(year) || year < MIN_ASTRO_YEAR || year > MAX_ASTRO_YEAR) {
    throw new ChartError(`Năm cần nằm trong khoảng ${MIN_ASTRO_YEAR} – ${MAX_ASTRO_YEAR}.`);
  }
  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1 || day > 31) {
    throw new ChartError(`Ngày dương lịch không hợp lệ (${day}/${month}/${year}).`);
  }
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (probe.getUTCFullYear() !== year || probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) {
    throw new ChartError(`Tháng ${month}/${year} không có ngày ${day}.`);
  }

  const jd = jdFromGregorian(day, month, year);
  let k = floor((jd - NEW_MOON_EPOCH_2000_JD) / SYNODIC_MONTH) + 1;
  let monthStart = getNewMoonDay(k, VN_UTC_OFFSET);
  while (monthStart > jd) {
    k -= 1;
    monthStart = getNewMoonDay(k, VN_UTC_OFFSET);
  }

  let a11 = getLunarMonth11(year, VN_UTC_OFFSET);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = year;
    a11 = getLunarMonth11(year - 1, VN_UTC_OFFSET);
  } else {
    lunarYear = year + 1;
    b11 = getLunarMonth11(year + 1, VN_UTC_OFFSET);
  }

  const lunarDay = jd - monthStart + 1;
  const diff = floor((monthStart - a11) / 29);
  let leap = false;
  let lunarMonth = diff + 11;

  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, VN_UTC_OFFSET);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) {
        leap = true;
      }
    }
  }

  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;

  return { day: lunarDay, month: lunarMonth, year: lunarYear, leap, jd };
}
