/**
 * Clean-room astronomical Vietnamese lunar calendar oracle.
 *
 * Strictly zero imports from `@dqcai/vn-lunar`, `tuvi-neo`, `iztro`, or `src/`.
 * Strictly zero precomputed lunar/new-moon/leap-month lookup tables.
 *
 * Implements Jean Meeus (*Astronomical Formulae for Calculators* /
 * *Astronomical Algorithms*, Ch. 7 & Ch. 49) and Hồ Ngọc Đức's published
 * Vietnamese lunar calendar algorithm directly from first principles.
 */

export const HEAVENLY_STEMS = [
  'Giáp',
  'Ất',
  'Bính',
  'Đinh',
  'Mậu',
  'Kỷ',
  'Canh',
  'Tân',
  'Nhâm',
  'Quý',
] as const;

export const EARTHLY_BRANCHES = [
  'Tý',
  'Sửu',
  'Dần',
  'Mão',
  'Thìn',
  'Tỵ',
  'Ngọ',
  'Mùi',
  'Thân',
  'Dậu',
  'Tuất',
  'Hợi',
] as const;

export interface LunarDateResult {
  day: number;
  month: number;
  year: number;
  leap: boolean;
  jd: number;
}

export interface SolarDateResult {
  day: number;
  month: number;
  year: number;
}

export interface CanChiResult {
  stemIndex: number;
  branchIndex: number;
  stem: (typeof HEAVENLY_STEMS)[number];
  branch: (typeof EARTHLY_BRANCHES)[number];
  label: string;
}

const SYNODIC_MONTH = 29.530588853;
const NEW_MOON_EPOCH_JD = 2415021.076998695;
const DEG_TO_RAD = Math.PI / 180;

/** Floor helper matching Hồ Ngọc Đức's notation. */
export function INT(d: number): number {
  return Math.floor(d);
}

/** Euclidean modulo returning a value in `[0, m)`. */
function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

/**
 * Convert a proleptic/historical calendar date `(dd, mm, yy)` to an integer
 * Julian Day Number (at noon UT). Handles the Gregorian/Julian calendar
 * cutover: October 15, 1582 (JD 2299161) onward uses Gregorian rules;
 * October 4, 1582 (JD 2299160) and earlier use Julian rules.
 */
export function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd =
    dd +
    INT((153 * m + 2) / 5) +
    365 * y +
    INT(y / 4) -
    INT(y / 100) +
    INT(y / 400) -
    32045;
  if (jd < 2299161) {
    jd =
      dd +
      INT((153 * m + 2) / 5) +
      365 * y +
      INT(y / 4) -
      32083;
  }
  return jd;
}

/**
 * Convert an integer Julian Day Number back to `[day, month, year]`.
 * Uses Gregorian rules for `jd > 2299160` and Julian rules otherwise.
 */
export function jdToDate(jd: number): [number, number, number] {
  let b: number;
  let c: number;
  if (jd > 2299160) {
    const a = jd + 32044;
    b = INT((4 * a + 3) / 146097);
    c = a - INT((b * 146097) / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = INT((4 * c + 3) / 1461);
  const e = c - INT((1461 * d) / 4);
  const m = INT((5 * e + 2) / 153);
  const day = e - INT((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * INT(m / 10);
  const year = b * 100 + d - 4800 + INT(m / 10);
  return [day, month, year];
}

/**
 * NASA Espenak & Meeus (2006) piecewise polynomial approximation of ΔT = TT − UT
 * in seconds for years 1800–2150+.
 */
export function deltaTSeconds(y: number): number {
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
 * Compute the Julian Day (fractional, UT) of the k-th new moon since
 * 1900-01-01 using Jean Meeus *Astronomical Algorithms* (2nd ed., Ch. 49)
 * full 25 periodic terms + 14 planetary arguments + NASA Espenak-Meeus ΔT.
 */
function newMoon(k: number): number {
  // Shift index from 1900 epoch (k=0) to J2000.0 epoch (k49=0 at 2000-01-06).
  const k49 = k - 1237;
  const T = k49 / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const T4 = T3 * T;
  const dr = DEG_TO_RAD;

  let JDE =
    2451550.09766 +
    29.530588861 * k49 +
    0.00015437 * T2 -
    0.00000015 * T3 +
    0.00000000073 * T4;
  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  const M = (2.5534 + 29.1053567 * k49 - 0.0000014 * T2 - 0.00000011 * T3) * dr;
  const Mp =
    (201.5643 + 385.81693528 * k49 + 0.0107582 * T2 + 0.00001238 * T3 - 0.000000058 * T4) * dr;
  const F =
    (160.7108 + 390.67050284 * k49 - 0.0016118 * T2 - 0.00000227 * T3 + 0.000000011 * T4) * dr;
  const Om = (124.7746 - 1.56375588 * k49 + 0.0020672 * T2 + 0.00000215 * T3) * dr;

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
    299.77 + 0.107408 * k49 - 0.009173 * T2,
    251.88 + 0.016321 * k49,
    251.83 + 26.651886 * k49,
    349.42 + 36.412478 * k49,
    84.66 + 18.206239 * k49,
    141.74 + 53.303771 * k49,
    207.14 + 2.453732 * k49,
    154.84 + 7.30686 * k49,
    34.52 + 27.261239 * k49,
    207.19 + 0.121824 * k49,
    291.34 + 1.844379 * k49,
    161.72 + 24.198154 * k49,
    239.56 + 25.513099 * k49,
    331.55 + 3.592518 * k49,
  ];
  const C: readonly number[] = [325, 165, 164, 126, 110, 62, 60, 56, 47, 42, 40, 37, 35, 23];
  for (let i = 0; i < 14; i++) {
    JDE += C[i] * 1e-6 * Math.sin(A[i] * dr);
  }

  const approxYear = 2000 + k49 / 12.3685;
  return JDE - deltaTSeconds(approxYear) / 86400;
}

/**
 * Compute the Sun's apparent/true ecliptic longitude in radians `[0, 2π)`
 * for a fractional Julian Day `jdn` (Meeus Ch. 25, truncated series).
 */
function sunLongitudeRadians(jdn: number): number {
  const T = (jdn - 2451545.0) / 36525;
  const T2 = T * T;
  const dr = DEG_TO_RAD;
  const M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L = L - Math.PI * 2 * INT(L / (Math.PI * 2));
  return L;
}

/**
 * Integer Julian Day of the k-th new moon in the given UTC offset (`timeZone`,
 * in hours; Vietnam is `7`, China is `8`).
 */
export function getNewMoonDay(k: number, timeZone = 7): number {
  return INT(newMoon(k) + 0.5 + timeZone / 24);
}

/**
 * Major solar term sector index (`0..11`, each spanning 30° of ecliptic
 * longitude starting at 0° Vernal Equinox) at 00:00 local time of `jdn`.
 * Sector `9` corresponds to `[270°, 300°)` (beginning at Đông Chí / Winter Solstice).
 */
export function getSunLongitude(jdn: number, timeZone = 7): number {
  return INT((sunLongitudeRadians(jdn - 0.5 - timeZone / 24) / Math.PI) * 6);
}

/**
 * Sun's ecliptic longitude in degrees `[0, 360)` at 00:00 local time of `jd`.
 */
export function getSolarTermLongitude(jd: number, timeZone = 7): number {
  return (sunLongitudeRadians(jd - 0.5 - timeZone / 24) * 180) / Math.PI;
}

/**
 * Integer Julian Day of the first day of lunar month 11 (the lunar month
 * containing the Winter Solstice / Đông Chí at 270°) for Gregorian year `yy`.
 */
export function getLunarMonth11(yy: number, timeZone = 7): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / SYNODIC_MONTH);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitude(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

/**
 * Offset (in lunar months after lunar month 11 starting at `a11`) of the
 * leap month inside a 13-month lunar year (`b11 - a11 > 365`).
 */
export function getLeapMonthOffset(a11: number, timeZone = 7): number {
  const k = INT((a11 - NEW_MOON_EPOCH_JD) / SYNODIC_MONTH + 0.5);
  let last = 0;
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

/**
 * Convert a solar calendar date `(dd, mm, yy)` into the Vietnamese lunar date
 * for the given UTC offset (`timeZone = 7` by default).
 */
export function convertSolar2Lunar(
  dd: number,
  mm: number,
  yy: number,
  timeZone = 7,
): LunarDateResult {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = INT((dayNumber - NEW_MOON_EPOCH_JD) / SYNODIC_MONTH);
  let nmIdx = k + 1;
  let monthStart = getNewMoonDay(nmIdx, timeZone);
  while (monthStart > dayNumber) {
    nmIdx -= 1;
    monthStart = getNewMoonDay(nmIdx, timeZone);
  }

  let a11 = getLunarMonth11(yy, timeZone);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, timeZone);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, timeZone);
  }

  const lunarDay = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let leap = false;
  let lunarMonth = diff + 11;

  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) {
        leap = true;
      }
    }
  }

  if (lunarMonth > 12) {
    lunarMonth = lunarMonth - 12;
  }
  if (lunarMonth >= 11 && diff < 4) {
    lunarYear -= 1;
  }

  return { day: lunarDay, month: lunarMonth, year: lunarYear, leap, jd: dayNumber };
}

/**
 * Convert a Vietnamese lunar date `(lunarDay, lunarMonth, lunarYear, lunarLeap)`
 * back to the corresponding solar date for `timeZone`, or `null` if the lunar
 * date does not exist (invalid month/day, non-existent leap month, or day 30
 * in a 29-day month).
 */
export function convertLunar2Solar(
  lunarDay: number,
  lunarMonth: number,
  lunarYear: number,
  lunarLeap: boolean,
  timeZone = 7,
): SolarDateResult | null {
  if (
    !Number.isInteger(lunarDay) ||
    !Number.isInteger(lunarMonth) ||
    !Number.isInteger(lunarYear) ||
    lunarMonth < 1 ||
    lunarMonth > 12 ||
    lunarDay < 1 ||
    lunarDay > 30
  ) {
    return null;
  }

  let a11: number;
  let b11: number;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, timeZone);
    b11 = getLunarMonth11(lunarYear, timeZone);
  } else {
    a11 = getLunarMonth11(lunarYear, timeZone);
    b11 = getLunarMonth11(lunarYear + 1, timeZone);
  }

  const k = INT(0.5 + (a11 - NEW_MOON_EPOCH_JD) / SYNODIC_MONTH);
  let off = lunarMonth - 11;
  if (off < 0) {
    off += 12;
  }

  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, timeZone);
    let leapMonth = leapOff - 2;
    if (leapMonth <= 0) {
      leapMonth += 12;
    }
    if (lunarLeap && lunarMonth !== leapMonth) {
      return null;
    }
    if (lunarLeap || off >= leapOff) {
      off += 1;
    }
  } else if (lunarLeap) {
    return null;
  }

  const monthStart = getNewMoonDay(k + off, timeZone);
  const nextMonthStart = getNewMoonDay(k + off + 1, timeZone);
  if (lunarDay > nextMonthStart - monthStart) {
    return null;
  }

  const [day, month, year] = jdToDate(monthStart + lunarDay - 1);
  return { day, month, year };
}

function buildCanChi(stemIndex: number, branchIndex: number): CanChiResult {
  const s = mod(stemIndex, 10);
  const b = mod(branchIndex, 12);
  const stem = HEAVENLY_STEMS[s];
  const branch = EARTHLY_BRANCHES[b];
  return { stemIndex: s, branchIndex: b, stem, branch, label: `${stem} ${branch}` };
}

/** Heavenly Stem & Earthly Branch of a lunar year (1984 = Giáp Tý). */
export function getYearCanChi(lunarYear: number): CanChiResult {
  return buildCanChi(lunarYear + 6, lunarYear + 8);
}

/** Heavenly Stem & Earthly Branch of a Julian Day Number (JD 2451545 = Mậu Ngọ). */
export function getDayCanChi(jd: number): CanChiResult {
  return buildCanChi(jd + 9, jd + 1);
}

/**
 * Heavenly Stem & Earthly Branch of a lunar month (`1..12`) via Ngũ Hổ Độn:
 * month 1 (Dần) stem is `(yearStem * 2 + 2) % 10`.
 */
export function getMonthCanChi(lunarYear: number, lunarMonth: number): CanChiResult {
  const yearStem = mod(lunarYear + 6, 10);
  const stemIndex = yearStem * 2 + 2 + (lunarMonth - 1);
  const branchIndex = lunarMonth + 1;
  return buildCanChi(stemIndex, branchIndex);
}

/**
 * Heavenly Stem & Earthly Branch of a double-hour (`hourBranchIndex`: 0=Tý … 11=Hợi)
 * via Ngũ Thử Độn: hour Tý stem is `(dayStem * 2) % 10`.
 */
export function getHourCanChi(dayStemIndex: number, hourBranchIndex: number): CanChiResult {
  const stemIndex = mod(dayStemIndex, 10) * 2 + mod(hourBranchIndex, 12);
  return buildCanChi(stemIndex, hourBranchIndex);
}
