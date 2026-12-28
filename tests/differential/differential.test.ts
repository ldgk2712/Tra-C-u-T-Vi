import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import os from 'node:os';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import * as fc from 'fast-check';
import { astro } from 'iztro';
import { BRANCHES, parseCanChi } from '../../src/core/canChi';
import { generateChart, generateChartWithRules } from '../../src/core/chart';
import { HOURS } from '../../src/core/constants';
import { toLunar, toSolar } from '../../src/core/lunar';
import { natalHoa } from '../../src/core/tuHoa';
import type { Element, Gender, HourKey } from '../../src/core/types';
import {
  EARTHLY_BRANCHES,
  convertLunar2Solar,
  convertSolar2Lunar,
} from '../oracles/astronomicalVnLunar';
import {
  LUU_HA_KNOWN_VARIANTS,
  buildReferenceChart,
  type Element as RefElement,
} from '../oracles/namPhaiReference';

const SEED = 20261228;
const NUM_RUNS = 10_000;

const HOUR_KEYS: readonly HourKey[] = HOURS.map((h) => h.key);
const GENDERS: readonly Gender[] = ['Nam giới', 'Nữ giới'];

const ELEMENT_MAP: Record<RefElement, Element> = {
  Kim: 'kim',
  Thủy: 'thuy',
  Mộc: 'moc',
  Hỏa: 'hoa',
  Thổ: 'tho',
};

const PALACE_NAME_FROM_REF: Record<string, string> = {
  Mệnh: 'Mệnh',
  'Phụ Mẫu': 'Phụ Mẫu',
  'Phúc Đức': 'Phúc Đức',
  'Điền Trạch': 'Điền Trạch',
  'Quan Lộc': 'Quan Lộc',
  'Nô Bộc': 'Nô Bộc',
  'Thiên Di': 'Thiên Di',
  'Tật Ách': 'Tật Ách',
  'Tài Bạch': 'Tài Bạch',
  'Tử Tức': 'Tử Tức',
  'Phu Thê': 'Phu Thê',
  'Huynh Đệ': 'Huynh Đệ',
};

const STAR_NAME_MAP_REF_TO_CORE: Record<string, string> = {
  'Lưu Niên Văn Tinh': 'Văn Tinh',
  'Thiên Hỷ': 'Thiên Hỷ',
  'Hóa Lộc': 'Hóa Lộc',
  'Hóa Quyền': 'Hóa Quyền',
  'Hóa Khoa': 'Hóa Khoa',
  'Hóa Kỵ': 'Hóa Kỵ',
};

const ZH_STEM_TO_VI: Record<string, string> = {
  甲: 'Giáp', 乙: 'Ất', 丙: 'Bính', 丁: 'Đinh', 戊: 'Mậu',
  己: 'Kỷ', 庚: 'Canh', 辛: 'Tân', 壬: 'Nhâm', 癸: 'Quý',
};

const ZH_BRANCH_TO_INDEX: Record<string, number> = {
  子: 0, 丑: 1, 寅: 2, 卯: 3, 辰: 4, 巳: 5,
  午: 6, 未: 7, 申: 8, 酉: 9, 戌: 10, 亥: 11,
};

const ZH_PALACE_TO_VI: Record<string, string> = {
  命宫: 'Mệnh', 父母: 'Phụ Mẫu', 福德: 'Phúc Đức', 田宅: 'Điền Trạch',
  官禄: 'Quan Lộc', 仆役: 'Nô Bộc', 迁移: 'Thiên Di', 疾厄: 'Tật Ách',
  财帛: 'Tài Bạch', 子女: 'Tử Tức', 夫妻: 'Phu Thê', 兄弟: 'Huynh Đệ',
};

const ZH_CUC_TO_NUMBER: Record<string, number> = {
  水二局: 2, 木三局: 3, 金四局: 4, 土五局: 5, 火六局: 6,
};

const ZH_MAJOR_TO_VI: Record<string, string> = {
  紫微: 'Tử Vi', 天机: 'Thiên Cơ', 太阳: 'Thái Dương', 武曲: 'Vũ Khúc',
  天同: 'Thiên Đồng', 廉贞: 'Liêm Trinh', 天府: 'Thiên Phủ', 太阴: 'Thái Âm',
  贪狼: 'Tham Lang', 巨门: 'Cự Môn', 天相: 'Thiên Tướng', 天梁: 'Thiên Lương',
  七杀: 'Thất Sát', 破军: 'Phá Quân',
};

const ZH_CONSENSUS_MINOR_TO_VI: Record<string, string> = {
  禄存: 'Lộc Tồn',
  擎羊: 'Kình Dương',
  陀罗: 'Đà La',
  文昌: 'Văn Xương',
  文曲: 'Văn Khúc',
  左辅: 'Tả Phù',
  右弼: 'Hữu Bật',
  地空: 'Địa Không',
  地劫: 'Địa Kiếp',
  天马: 'Thiên Mã',
  红鸾: 'Hồng Loan',
  天喜: 'Thiên Hỷ',
};

// Stars verified against clean-room Nam Phái oracle (name in core -> name in ref).
const NAM_PHAI_CHECKED_STARS: readonly string[] = [
  'Tử Vi', 'Thiên Cơ', 'Thái Dương', 'Vũ Khúc', 'Thiên Đồng', 'Liêm Trinh',
  'Thiên Phủ', 'Thái Âm', 'Tham Lang', 'Cự Môn', 'Thiên Tướng', 'Thiên Lương',
  'Thất Sát', 'Phá Quân',
  // Vòng Thái Tuế
  'Thái Tuế', 'Thiếu Dương', 'Tang Môn', 'Thiếu Âm', 'Quan Phù', 'Tử Phù',
  'Tuế Phá', 'Long Đức', 'Bạch Hổ', 'Phúc Đức', 'Điếu Khách', 'Trực Phù',
  // Vòng Bác Sĩ / Lộc Tồn
  'Lộc Tồn', 'Bác Sĩ', 'Lực Sĩ', 'Thanh Long', 'Tiểu Hao', 'Tướng Quân',
  'Tấu Thư', 'Phi Liêm', 'Hỷ Thần', 'Bệnh Phù', 'Đại Hao', 'Phục Binh', 'Quan Phủ',
  // Lục Sát & Lục Cát
  'Kình Dương', 'Đà La', 'Địa Kiếp', 'Địa Không', 'Hỏa Tinh', 'Linh Tinh',
  'Văn Xương', 'Văn Khúc', 'Tả Phù', 'Hữu Bật', 'Thiên Khôi', 'Thiên Việt',
  // Phụ tinh
  'Ân Quang', 'Thiên Quý', 'Tam Thai', 'Bát Tọa', 'Thai Phụ', 'Phong Cáo',
  'Long Trì', 'Phượng Các', 'Giải Thần', 'Thiên Khốc', 'Thiên Hư',
  'Thiên Đức', 'Nguyệt Đức', 'Thiên Hình', 'Thiên Riêu', 'Thiên Y',
  'Quốc Ấn', 'Đường Phù', 'Đào Hoa', 'Hồng Loan', 'Thiên Hỷ',
  'Thiên Giải', 'Địa Giải', 'Thiên Tài', 'Thiên Thọ', 'Thiên Thương', 'Thiên Sứ',
  'Thiên La', 'Địa Võng', 'Cô Thần', 'Quả Tú', 'Thiên Mã', 'Phá Toái',
  'Thiên Quan', 'Thiên Phúc', 'Lưu Hà', 'Thiên Trù', 'Kiếp Sát', 'Hoa Cái',
  'Lưu Niên Văn Tinh', 'Đẩu Quân', 'Thiên Không',
];

function coreStarNameFromRef(refName: string): string {
  return STAR_NAME_MAP_REF_TO_CORE[refName] ?? refName;
}

function normStar(name: string): string {
  return name.replace(/\s+/g, ' ').trim();
}

function formatDob(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function indexStars(chart: ReturnType<typeof generateChart>) {
  const byName = new Map<string, { branch: number; status: string | null }[]>();
  for (const p of chart.palaces) {
    for (const s of [...p.mainStars, ...p.goodStars, ...p.badStars]) {
      const list = byName.get(normStar(s.name)) ?? [];
      list.push({ branch: p.branch, status: s.status });
      byName.set(normStar(s.name), list);
    }
  }
  return byName;
}

function indexAnnualStars(chart: ReturnType<typeof generateChart>) {
  const byName = new Map<string, number>();
  for (const p of chart.palaces) {
    for (const s of p.annualStars) {
      byName.set(normStar(s.name), p.branch);
    }
  }
  return byName;
}

// Weighted arbitrary covering 1900-2100 including edge dates (Jan/Feb Tet boundaries, leap months, Dec 31).
const KNOWN_LEAP_DATES: readonly [number, number, number][] = [
  [1995, 9, 25], [1995, 10, 12], [1995, 10, 20],
  [2001, 5, 23], [2001, 6, 10], [2001, 6, 18],
  [2004, 3, 21], [2004, 4, 8],  [2004, 4, 15],
  [2012, 5, 21], [2012, 6, 10], [2012, 6, 15],
  [2014, 10, 24], [2014, 11, 10], [2014, 11, 18],
  [2017, 7, 23], [2017, 8, 10], [2017, 8, 18],
  [2020, 5, 23], [2020, 6, 10], [2020, 6, 15],
  [2023, 3, 22], [2023, 4, 4],  [2023, 4, 10], [2023, 4, 19],
  [2025, 7, 25], [2025, 8, 10], [2025, 8, 18],
  [2028, 6, 23], [2028, 7, 10], [2028, 7, 18],
];

const birthCaseArb = fc
  .record({
    mode: fc.integer({ min: 0, max: 99 }),
    year: fc.integer({ min: 1900, max: 2100 }),
    month: fc.integer({ min: 1, max: 12 }),
    day: fc.integer({ min: 1, max: 31 }),
    leapIdx: fc.integer({ min: 0, max: KNOWN_LEAP_DATES.length - 1 }),
    hourIndex: fc.integer({ min: 0, max: 11 }),
    genderIdx: fc.integer({ min: 0, max: 1 }),
    viewYear: fc.integer({ min: 1900, max: 2100 }),
  })
  .map((r) => {
    let { year, month, day } = r;
    if (r.mode < 5) {
      [year, month, day] = KNOWN_LEAP_DATES[r.leapIdx];
    } else if (r.mode < 15) {
      // Tet / year boundary focus (Jan 1 - Feb 28)
      month = r.mode < 10 ? 1 : 2;
      day = Math.min(day, month === 1 ? 31 : 28);
    } else {
      const maxDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
      day = Math.min(day, maxDay);
    }
    return {
      year,
      month,
      day,
      dob: formatDob(year, month, day),
      hourIndex: r.hourIndex,
      hour: HOUR_KEYS[r.hourIndex],
      gender: GENDERS[r.genderIdx],
      genderRef: (r.genderIdx === 0 ? 'male' : 'female') as 'male' | 'female',
      genderZh: (r.genderIdx === 0 ? '男' : '女') as '男' | '女',
      viewYear: r.viewYear,
    };
  });

test('Test 1 — Exhaustive 73,414-day lunar calendar audit (1900-01-01 .. 2100-12-31)', () => {
  const start = Date.UTC(1900, 0, 1);
  const end = Date.UTC(2100, 11, 31);
  let totalDays = 0;
  let leapDays = 0;
  let utc7VsUtc8Diffs = 0;
  let diffDaysVsHistoricalMeeus = 0;
  let pre1968MatchedTz8Only = 0;
  let post1968MatchedTz7Only = 0;
  const diffRuns: string[] = [];
  let inDiffRun = false;

  for (let ms = start; ms <= end; ms += 86_400_000) {
    const dt = new Date(ms);
    const year = dt.getUTCFullYear();
    const month = dt.getUTCMonth() + 1;
    const day = dt.getUTCDate();
    totalDays += 1;

    const appLunar = toLunar({ day, month, year });
    const meeus7 = convertSolar2Lunar(day, month, year, 7);
    const meeus8 = convertSolar2Lunar(day, month, year, 8);
    const historicalTz = year < 1968 ? 8 : 7;
    const meeusHist = historicalTz === 8 ? meeus8 : meeus7;

    if (appLunar.leap) leapDays += 1;
    assert.ok(meeus7.day >= 1 && meeus7.day <= 30, `meeus7 invalid day on ${formatDob(year, month, day)}: ${meeus7.day}`);
    assert.ok(meeus8.day >= 1 && meeus8.day <= 30, `meeus8 invalid day on ${formatDob(year, month, day)}: ${meeus8.day}`);

    const same7 =
      appLunar.day === meeus7.day &&
      appLunar.month === meeus7.month &&
      appLunar.year === meeus7.year &&
      appLunar.leap === meeus7.leap;
    const same8 =
      appLunar.day === meeus8.day &&
      appLunar.month === meeus8.month &&
      appLunar.year === meeus8.year &&
      appLunar.leap === meeus8.leap;

    if (year < 1968 && same8 && !same7) pre1968MatchedTz8Only += 1;
    if (year >= 1968 && same7 && !same8) post1968MatchedTz7Only += 1;

    const sameHist = historicalTz === 8 ? same8 : same7;
    if (!sameHist) {
      diffDaysVsHistoricalMeeus += 1;
      if (!inDiffRun) {
        diffRuns.push(
          `${formatDob(year, month, day)} (UTC+${historicalTz}): app=${appLunar.day}/${appLunar.month}${appLunar.leap ? 'N' : ''}/${appLunar.year} vs meeus=${meeusHist.day}/${meeusHist.month}${meeusHist.leap ? 'N' : ''}/${meeusHist.year}`,
        );
      }
      inDiffRun = true;
    } else {
      inDiffRun = false;
    }

    // 100% bijective roundtrip on both engines across every single day
    const appSolar = toSolar({ day: appLunar.day, month: appLunar.month, year: appLunar.year }, appLunar.leap);
    assert.deepEqual(appSolar, { day, month, year }, `app toSolar roundtrip failed on ${formatDob(year, month, day)}`);

    const meeusSolar = convertLunar2Solar(meeus7.day, meeus7.month, meeus7.year, meeus7.leap, 7);
    assert.deepEqual(meeusSolar, { day, month, year }, `meeus7 toSolar roundtrip failed on ${formatDob(year, month, day)}`);

    if (
      meeus7.day !== meeus8.day ||
      meeus7.month !== meeus8.month ||
      meeus7.year !== meeus8.year ||
      meeus7.leap !== meeus8.leap
    ) {
      utc7VsUtc8Diffs += 1;
    }
  }

  console.log(
    `[Diff Test 1 — Calendar] totalDays=${totalDays}, leapDays=${leapDays}, utc7VsUtc8Diffs=${utc7VsUtc8Diffs}, pre1968MatchedTz8Only=${pre1968MatchedTz8Only}, post1968MatchedTz7Only=${post1968MatchedTz7Only}, diffDaysVsHistMeeus=${diffDaysVsHistoricalMeeus}, diffRuns=${diffRuns.length}`,
  );
  console.log('[Diff Test 1 — Near-midnight New Moon boundary runs]', diffRuns);

  assert.equal(totalDays, 73_414, 'Expected exact 73,414 days from 1900-01-01 to 2100-12-31');
  // Meeus Ch. 49 + NASA ΔT: strictly <= 6 near-midnight New Moon runs across ~2,487 lunar months,
  // and strictly 1 post-1968 boundary (2054-05-07, New Moon 17:00:23 UTC = 00:00:23 UTC+7 on May 8).
  const post1968Runs = diffRuns.filter((r) => Number(r.slice(0, 4)) >= 1968);
  assert.ok(diffRuns.length <= 6, `Too many lunar boundary diff runs: ${diffRuns.length}`);
  assert.equal(post1968Runs.length, 1, `Expected strictly 1 post-1968 boundary run, got ${post1968Runs.length}: ${post1968Runs.join(', ')}`);
  assert.ok(post1968Runs[0].startsWith('2054-05-07'), `Unexpected post-1968 boundary: ${post1968Runs[0]}`);
  assert.ok(pre1968MatchedTz8Only > 500, 'Expected @dqcai/vn-lunar pre-1968 to follow UTC+8');
  assert.ok(post1968MatchedTz7Only > 200, 'Expected @dqcai/vn-lunar post-1968 to follow UTC+7 (Decree 121-CP)');
  assert.ok(utc7VsUtc8Diffs > 0, 'Expected UTC+7 vs UTC+8 lunar differences');
  // Spot check famous 1985 Tết Ất Sửu divergence (VN 21/01/1985 vs CN 20/02/1985)
  assert.deepEqual(toLunar({ day: 21, month: 1, year: 1985 }), { day: 1, month: 1, year: 1985, leap: false });
  assert.equal(convertSolar2Lunar(21, 1, 1985, 8).month, 12);
});

test(`Test 2 — ${NUM_RUNS}-case differential audit: AstroTuVi vs clean-room Nam Phái oracle`, () => {
  let cases = 0;
  let matchedLunarCases = 0;
  let skippedNearMidnightBoundary = 0;
  let leapCases = 0;
  let ziCases = 0;
  const explainedVariants = {
    chuThanTyYear: 0,
    chuMenhMaoDau: 0,
    luuHaVariant: 0,
    secondaryBrightnessDiffs: 0,
    tuviNeoNamingDiffs: 0,
  };
  const unexplainedDiffs: string[] = [];

  fc.assert(
    fc.property(birthCaseArb, (bc) => {
      cases += 1;
      if (bc.hourIndex === 0) ziCases += 1;

      const chart = generateChart({
        name: 'DiffTest',
        dob: bc.dob,
        hour: bc.hour,
        gender: bc.gender,
        viewYear: bc.viewYear,
      });
      const historicalTz = bc.year < 1968 ? 8 : 7;
      const ref = buildReferenceChart({
        day: bc.day,
        month: bc.month,
        year: bc.year,
        hourBranch: bc.hourIndex,
        gender: bc.genderRef,
        timeZone: historicalTz,
        viewYear: bc.viewYear,
        khoiVietCanhVariant: 'ngo_dan',
        leapMonthRule: 'keep',
      });

      if (chart.info.lunar.leap) leapCases += 1;

      // Near-midnight New Moon boundary between precomputed TK19-TK22 and truncated Meeus (~0.2% of days)
      if (
        chart.info.lunar.day !== ref.lunar.day ||
        chart.info.lunar.month !== ref.lunar.month ||
        chart.info.lunar.year !== ref.lunar.year ||
        chart.info.lunar.leap !== ref.lunar.leap
      ) {
        skippedNearMidnightBoundary += 1;
        return;
      }
      matchedLunarCases += 1;

      const tag = `${bc.dob} ${bc.hour} ${bc.gender} (vy=${bc.viewYear})`;
      const fail = (msg: string): never => {
        if (unexplainedDiffs.length < 30) unexplainedDiffs.push(`${tag}: ${msg}`);
        return assert.fail(`${tag}: ${msg}`);
      };

      // Calendar & Can Chi
      if (
        chart.info.lunar.day !== ref.lunar.day ||
        chart.info.lunar.month !== ref.lunar.month ||
        chart.info.lunar.year !== ref.lunar.year ||
        chart.info.lunar.leap !== ref.lunar.leap
      ) {
        fail(`lunar mismatch ${JSON.stringify(chart.info.lunar)} vs ${JSON.stringify(ref.lunar)}`);
      }
      if (chart.info.yearCanChi !== ref.yearCanChi.label) fail(`yearCanChi ${chart.info.yearCanChi} vs ${ref.yearCanChi.label}`);
      if (chart.info.monthCanChi !== ref.monthCanChi.label) fail(`monthCanChi ${chart.info.monthCanChi} vs ${ref.monthCanChi.label}`);
      if (chart.info.dayCanChi !== ref.dayCanChi.label) fail(`dayCanChi ${chart.info.dayCanChi} vs ${ref.dayCanChi.label}`);
      if (chart.info.hourCanChi !== ref.hourCanChi.label) fail(`hourCanChi ${chart.info.hourCanChi} vs ${ref.hourCanChi.label}`);

      // Basic metadata
      if (chart.info.amDuong.toLowerCase() !== ref.amDuong.toLowerCase()) fail(`amDuong ${chart.info.amDuong} vs ${ref.amDuong}`);
      if (chart.info.amDuongLy.toLowerCase() !== ref.amDuongLy.toLowerCase()) fail(`amDuongLy ${chart.info.amDuongLy} vs ${ref.amDuongLy}`);
      if (chart.info.menhElement !== ELEMENT_MAP[ref.menhElement]) fail(`menhElement ${chart.info.menhElement} vs ${ref.menhElement}`);
      if (chart.info.cucNumber !== ref.cucNumber) fail(`cucNumber ${chart.info.cucNumber} vs ${ref.cucNumber}`);
      if (chart.info.cucElement !== ELEMENT_MAP[ref.cucElement]) fail(`cucElement ${chart.info.cucElement} vs ${ref.cucElement}`);

      // Chủ Mệnh & Chủ Thân (document known Tý-year Chủ Thân difference)
      if (chart.info.menhChu !== ref.chuMenh) {
        fail(`menhChu ${chart.info.menhChu} vs ${ref.chuMenh}`);
      }
      if (ref.yearCanChi.branchIndex === 3 || ref.yearCanChi.branchIndex === 9) {
        explainedVariants.chuMenhMaoDau += 1;
      }
      if (chart.info.thanChu !== ref.chuThan) {
        if (ref.yearCanChi.branchIndex === 0 && chart.info.thanChu === 'Hỏa Tinh' && ref.chuThan === 'Linh Tinh') {
          explainedVariants.chuThanTyYear += 1;
        } else {
          fail(`thanChu ${chart.info.thanChu} vs ${ref.chuThan}`);
        }
      }

      // 12 palaces: Mệnh, Thân, names, stems, Tuần, Triệt, Đại Vận, Tiểu Hạn
      const coreMenh = chart.palaces.find((p) => p.name === 'Mệnh')!.branch;
      const coreThan = chart.palaces.find((p) => p.isThan)!.branch;
      if (coreMenh !== ref.menhBranch) fail(`menhBranch ${coreMenh} vs ${ref.menhBranch}`);
      if (coreThan !== ref.thanBranch) fail(`thanBranch ${coreThan} vs ${ref.thanBranch}`);

      for (let b = 0; b < 12; b++) {
        const cp = chart.palaces[b];
        const rp = ref.palaces[b];
        if (cp.name !== PALACE_NAME_FROM_REF[rp.name]) fail(`palace[${b}].name ${cp.name} vs ${rp.name}`);
        if (cp.stem !== rp.stemName) fail(`palace[${b}].stem ${cp.stem} vs ${rp.stemName}`);
        if (cp.isTuan !== rp.isTuan) fail(`palace[${b}].isTuan ${cp.isTuan} vs ${rp.isTuan}`);
        if (cp.isTriet !== rp.isTriet) fail(`palace[${b}].isTriet ${cp.isTriet} vs ${rp.isTriet}`);
        if (cp.daiVanStart !== rp.daiVanStart) fail(`palace[${b}].daiVanStart ${cp.daiVanStart} vs ${rp.daiVanStart}`);
        if (cp.tieuHan !== rp.tieuHanBranchName) fail(`palace[${b}].tieuHan ${cp.tieuHan} vs ${rp.tieuHanBranchName}`);
      }

      // Stars: positions + exact chính tinh & Đà La brightness
      const coreStars = indexStars(chart);
      for (const refStarName of NAM_PHAI_CHECKED_STARS) {
        const coreName = coreStarNameFromRef(refStarName);
        const refBranch = ref.starBranches[refStarName];
        if (refBranch === undefined) fail(`oracle missing star ${refStarName}`);
        const matches = coreStars.get(coreName);
        if (!matches || matches.length === 0) {
          // Documented Lưu Hà school variant handled below; otherwise fail
          return fail(`core missing star ${coreName} (ref=${refStarName})`);
        }
        const coreBranch = matches[0].branch;
        if (coreBranch !== refBranch) {
          // Known school variant: Lưu Hà (tuvi-neo table differs on Đinh/Mậu/Canh/Tân or Tân Biên variants)
          if (refStarName === 'Lưu Hà') {
            const stem = ref.yearCanChi.stem;
            if (stem === 'Đinh' || stem === 'Mậu' || stem === 'Canh' || stem === 'Tân') {
              explainedVariants.luuHaVariant += 1;
              continue;
            }
          }
          // Known tuvi-neo vs Tân Biên Thiên Không check (Vòng Thái Tuế vs Kiếp Sát): log only if verified
          fail(`star ${coreName} branch ${coreBranch} (${BRANCHES[coreBranch]}) vs ref ${refBranch} (${EARTHLY_BRANCHES[refBranch]})`);
        }

        const refBright = ref.starBrightness[refStarName];
        const coreBright = matches[0].status;
        if (refBright !== undefined && coreBright !== refBright) {
          // Chính Tinh & Đà La brightness must match 100%!
          const isMain = NAM_PHAI_CHECKED_STARS.indexOf(refStarName) < 14;
          if (isMain || coreName === 'Đà La') {
            fail(`star ${coreName} brightness at ${BRANCHES[coreBranch]}: core=${coreBright} vs ref=${refBright}`);
          } else {
            explainedVariants.secondaryBrightnessDiffs += 1;
          }
        }
      }

      // Tứ Hóa (4 Hóa)
      const coreHoa = natalHoa(chart);
      if (coreHoa.length !== 4 || ref.tuHoa.length !== 4) fail(`tuHoa count ${coreHoa.length} vs ${ref.tuHoa.length}`);
      for (let i = 0; i < 4; i++) {
        if (
          coreHoa[i].hoa !== ref.tuHoa[i].hoa ||
          coreHoa[i].star !== ref.tuHoa[i].star ||
          coreHoa[i].palace.branch !== ref.tuHoa[i].branch
        ) {
          fail(`tuHoa[${i}] ${coreHoa[i].hoa}:${coreHoa[i].star}@${coreHoa[i].palace.branch} vs ${ref.tuHoa[i].hoa}:${ref.tuHoa[i].star}@${ref.tuHoa[i].branch}`);
        }
      }

      // 11 Sao Lưu (using 'suu_mui' matching AstroTuVi's default annual Khôi/Việt for Canh)
      const refAnnual = buildReferenceChart({
        day: bc.day,
        month: bc.month,
        year: bc.year,
        hourBranch: bc.hourIndex,
        gender: bc.genderRef,
        timeZone: historicalTz,
        viewYear: bc.viewYear,
        khoiVietCanhVariant: 'suu_mui',
        leapMonthRule: 'keep',
      }).saoLuu!;
      const coreAnnual = indexAnnualStars(chart);
      assert.equal(refAnnual.length, 11);
      for (const ls of refAnnual) {
        const coreName = ls.name.replace(/^Lưu\s+/, 'L.');
        const coreBranch = coreAnnual.get(coreName);
        if (coreBranch !== ls.branch) {
          fail(`annual star ${coreName} (vy=${bc.viewYear}): core=${coreBranch} vs ref=${ls.branch}`);
        }
      }
    }),
    { numRuns: NUM_RUNS, seed: SEED },
  );

  console.log(
    `[Diff Test 2 — Nam Phái Oracle] cases=${cases}, matchedLunar=${matchedLunarCases}, skippedBoundary=${skippedNearMidnightBoundary}, leapCases=${leapCases}, ziCases=${ziCases}, unexplained=${unexplainedDiffs.length}, explainedVariants=${JSON.stringify(explainedVariants)}`,
  );
  assert.equal(unexplainedDiffs.length, 0);
  assert.ok(matchedLunarCases > 9_800, `Expected >9800 matched lunar cases, got ${matchedLunarCases}`);
  assert.ok(leapCases > 100, `Expected substantial leap-month coverage, got ${leapCases}`);
  assert.ok(ziCases > 500, `Expected substantial giờ Tý coverage, got ${ziCases}`);
});

const IZTRO_RUNS = 10_000;

interface IztroWorkerResult {
  total: number;
  matchedLunarCases: number;
  utc7VsUtc8Cases: number;
  schoolDivergences: {
    khoiVietCanh: number;
    hoaLinh: number;
    tuHoa: number;
    trangSinhNu: number;
  };
  unexplainedDiffs: string[];
}

function runIztroWorker(cases: unknown[]): Promise<IztroWorkerResult> {
  const workerPath = fileURLToPath(new URL('./iztroWorker.ts', import.meta.url));
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['--import', 'tsx', workerPath], {
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    child.stdout.on('data', (chunk) => stdout.push(Buffer.from(chunk)));
    child.stderr.on('data', (chunk) => stderr.push(Buffer.from(chunk)));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`iztroWorker exited ${code}: ${Buffer.concat(stderr).toString('utf8')}`));
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(stdout).toString('utf8')) as IztroWorkerResult);
      } catch (err) {
        reject(err);
      }
    });
    child.stdin.end(JSON.stringify({ cases }));
  });
}

test(`Test 3 — ${IZTRO_RUNS}-case differential audit: AstroTuVi vs SylarLong/iztro (v2.7.1)`, async () => {
  const samples = await fc.sample(birthCaseArb, { numRuns: IZTRO_RUNS, seed: SEED });
  const workerCount = Math.max(1, Math.min(12, os.cpus().length));
  const chunkSize = Math.ceil(samples.length / workerCount);
  const chunks: unknown[][] = [];
  for (let i = 0; i < samples.length; i += chunkSize) {
    chunks.push(samples.slice(i, i + chunkSize));
  }

  const results = await Promise.all(chunks.map((chunk) => runIztroWorker(chunk)));

  let total = 0;
  let matchedLunarCases = 0;
  let utc7VsUtc8Cases = 0;
  const schoolDivergences = {
    khoiVietCanh: 0,
    hoaLinh: 0,
    tuHoa: 0,
    trangSinhNu: 0,
  };
  const unexplainedDiffs: string[] = [];

  for (const r of results) {
    total += r.total;
    matchedLunarCases += r.matchedLunarCases;
    utc7VsUtc8Cases += r.utc7VsUtc8Cases;
    schoolDivergences.khoiVietCanh += r.schoolDivergences.khoiVietCanh;
    schoolDivergences.hoaLinh += r.schoolDivergences.hoaLinh;
    schoolDivergences.tuHoa += r.schoolDivergences.tuHoa;
    schoolDivergences.trangSinhNu += r.schoolDivergences.trangSinhNu;
    unexplainedDiffs.push(...r.unexplainedDiffs);
  }

  // Explicit leap-month split_15 vs iztro fixLeap: true check
  const leapSplitDates: readonly [number, number, number][] = [
    [2023, 4, 10], // 20/2 nhuận 2023 (>15 -> tháng 3)
    [2020, 6, 15], // 24/4 nhuận 2020 (>15 -> tháng 5)
    [2017, 8, 10], // 19/6 nhuận 2017 (>15 -> tháng 7)
  ];
  for (const [y, m, d] of leapSplitDates) {
    const dob = formatDob(y, m, d);
    const coreSplit = generateChartWithRules(
      { name: 'Leap', dob, hour: 'thin', gender: 'Nam giới', viewYear: 2026 },
      { leapMonthPolicy: 'split_15' },
    );
    const izSplit = astro.bySolar(`${y}-${m}-${d}`, 4, '男', true, 'zh-CN');
    const coreMenh = coreSplit.palaces.find((p) => p.name === 'Mệnh')!.branch;
    const izMenh = ZH_BRANCH_TO_INDEX[izSplit.earthlyBranchOfSoulPalace];
    assert.equal(coreMenh, izMenh, `split_15 vs iztro fixLeap=true Mệnh mismatch on ${dob}`);
  }

  console.log(
    `[Diff Test 3 — iztro v2.7.1] workers=${chunks.length}, total=${total}, matchedLunar=${matchedLunarCases}, utc7VsUtc8=${utc7VsUtc8Cases}, unexplained=${unexplainedDiffs.length}, schoolDivergences=${JSON.stringify(schoolDivergences)}`,
  );
  assert.equal(total, IZTRO_RUNS);
  assert.equal(unexplainedDiffs.length, 0, unexplainedDiffs.slice(0, 10).join('; '));
  assert.ok(matchedLunarCases > 9_000, `Expected >9000 matched lunar cases, got ${matchedLunarCases}`);
});
