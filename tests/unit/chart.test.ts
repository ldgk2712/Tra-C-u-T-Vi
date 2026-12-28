import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { generateLaSo } from 'tuvi-neo';
import {
  currentDaiVan,
  daiVanTimeline,
  elementCounts,
  fullRelationsOf,
  giapCungOf,
  nhiHopOf,
  relationsOf,
  tamPhuongTuChinh,
  tieuHanPalace,
} from '../../src/core/analysis';
import { ChartError, generateChart, generateChartWithRules, withViewYear } from '../../src/core/chart';
import { HOURS } from '../../src/core/constants';
import { leapMonthOf, toIso, toLunar, toSolar } from '../../src/core/lunar';
import { RULESET_VERSION, TUVI_RULESET, getRuleById, getRulesetSummary } from '../../src/core/rules';
import { TU_HOA_BY_STEM, natalHoa } from '../../src/core/tuHoa';
import type { BirthInput, HourKey } from '../../src/core/types';

const base: BirthInput = { name: 'A', dob: '1990-05-15', hour: 'thin', gender: 'Nam giới', viewYear: 2026 };

test('khớp lá số tham chiếu: can cung, Đại Vận, Tiểu Hạn, Tràng Sinh, chính tinh', () => {
  const ref = JSON.parse(readFileSync(new URL('../fixtures/reference-chart.json', import.meta.url), 'utf8'));
  const chart = generateChart({ name: '', dob: ref.dob, hour: ref.hour, gender: ref.gender, viewYear: 2026 });
  assert.equal(chart.info.monthCanChi, ref.monthCanChi);
  assert.equal(chart.info.dayCanChi, ref.dayCanChi);
  assert.equal(chart.info.hourCanChi, ref.hourCanChi);
  for (const want of ref.palaces) {
    const p = chart.palaces.find((x) => x.id === want.id)!;
    assert.equal(p.name.toUpperCase(), want.name);
    assert.equal(p.stem[0], want.canChi[0]);
    assert.equal(p.daiVanStart, want.age);
    assert.equal(p.tieuHan, want.tieuHan);
    assert.equal(p.trangSinh, want.trangSinh);
    assert.deepEqual([p.isThan, p.isTuan, p.isTriet], [want.than, want.tuan, want.triet]);
    assert.deepEqual(p.mainStars.map((s) => s.name), want.mainStars);
  }
});

test('Đại Vận tự tính trùng với dữ liệu Đại Vận có sẵn của tuvi-neo', () => {
  for (let year = 1940; year < 2020; year++) {
    for (const gender of ['Nam giới', 'Nữ giới'] as const) {
      const hour = HOURS[year % 12];
      const chart = generateChart({ ...base, dob: `${year}-08-1${year % 10}`, hour: hour.key, gender });
      const raw = generateLaSo({ name: '', gender: gender === 'Nam giới' ? 'male' : 'female', birth: { isLunar: false, year, month: 8, day: 10 + (year % 10), hour: hour.hour } }).getRawData();
      const cycles = raw.boSao.filter((s) => s.type === 'D');
      assert.equal(cycles.length, 10);
      cycles.forEach((s) => assert.equal(chart.palaces[s.pos - 1].daiVanStart, s.id));
    }
  }
});

test('mọi lá số có đủ 14 chính tinh, 4 Hóa, 11 sao lưu, đúng một Thân và một Tiểu Hạn', () => {
  for (let i = 0; i < 400; i++) {
    const chart = generateChart({ ...base, dob: toIso({ year: 1900 + ((i * 7) % 180), month: (i % 12) + 1, day: (i % 28) + 1 }), hour: HOURS[i % 12].key, gender: i % 2 ? 'Nam giới' : 'Nữ giới', viewYear: 2000 + (i % 60) });
    const all = chart.palaces;
    assert.equal(all.flatMap((p) => p.mainStars).length, 14);
    assert.equal(all.flatMap((p) => p.annualStars).length, 11);
    assert.equal(all.filter((p) => p.isThan).length, 1);
    assert.equal(all.filter((p) => p.isTuan).length, 2);
    assert.equal(all.filter((p) => p.isTriet).length, 2);
    assert.equal(new Set(all.map((p) => p.tieuHan)).size, 12);
    assert.ok(tieuHanPalace(chart));
    // Bảng Tứ Hóa và vị trí Hóa do thư viện an phải nói cùng một điều.
    const hoa = natalHoa(chart);
    assert.equal(hoa.length, 4);
    hoa.forEach((h) => assert.ok([...h.palace.goodStars, ...h.palace.badStars].some((s) => s.name === h.hoa), `${h.hoa} ${h.star}`));
  }
  assert.equal(Object.keys(TU_HOA_BY_STEM).length, 10);
});

test('đổi năm xem không đụng tới sao bản mệnh và đảo ngược được', () => {
  const chart = generateChart(base);
  const next = withViewYear(chart, 2031);
  assert.deepEqual(next.palaces.map((p) => ({ ...p, annualStars: [] })), chart.palaces.map((p) => ({ ...p, annualStars: [] })));
  assert.deepEqual(next, generateChart({ ...base, viewYear: 2031 }));
  assert.deepEqual(withViewYear(next, 2026), chart);
});

test('Đại Vận hiện tại, trước tuổi khởi vận và mốc năm', () => {
  const chart = generateChart(base);
  const now = currentDaiVan(chart)!;
  assert.ok(chart.info.age >= now.fromAge && chart.info.age <= now.toAge);
  assert.ok(now.fromYear <= 2026 && now.toYear >= 2026);
  assert.equal(daiVanTimeline(chart).length, 12);
  assert.equal(currentDaiVan(withViewYear(chart, 1990)), null);
});

test('tam hợp, xung chiếu và đếm ngũ hành', () => {
  assert.deepEqual(relationsOf(6), { tamHop: [10, 2], xungChieu: 0 });
  const chart = generateChart(base);
  const group = tamPhuongTuChinh(chart, chart.palaces.findIndex((p) => p.name === 'Mệnh'));
  assert.deepEqual(group.map((p) => p.name).sort(), ['Mệnh', 'Quan Lộc', 'Thiên Di', 'Tài Bạch'].sort());
  const total = elementCounts(group).reduce((n, e) => n + e.main.length + e.minor.length, 0);
  assert.equal(total, group.reduce((n, p) => n + p.mainStars.length + p.goodStars.length + p.badStars.length, 0));
});

test('dữ liệu sai báo lỗi, không trả về lá số khác', () => {
  const bad = (patch: Partial<BirthInput>) => assert.throws(() => generateChart({ ...base, ...patch }), ChartError);
  bad({ dob: '2023-02-30' });
  bad({ dob: '' });
  bad({ dob: '1800-01-01' });
  bad({ hour: 'xx' as HourKey });
  bad({ viewYear: NaN });
});

test('hồ sơ cũ lưu DD/MM/YYYY vẫn mở được', () => {
  assert.deepEqual(generateChart({ ...base, dob: '15/05/1990' }), generateChart(base));
});

test('đổi âm lịch ↔ dương lịch, gồm tháng nhuận', () => {
  for (let i = 0; i < 3000; i++) {
    const d = new Date(Date.UTC(1900, 1, 1) + i * 24 * 86_400_000);
    const solar = { day: d.getUTCDate(), month: d.getUTCMonth() + 1, year: d.getUTCFullYear() };
    if (solar.year > 2099) break;
    const lunar = toLunar(solar);
    assert.deepEqual(toSolar(lunar, lunar.leap), solar);
  }
  assert.equal(leapMonthOf(2023), 2);
  assert.equal(leapMonthOf(2024), null);
  assert.deepEqual(toSolar({ day: 1, month: 2, year: 2023 }, true), { day: 22, month: 3, year: 2023 });
  assert.equal(toSolar({ day: 1, month: 3, year: 2023 }, true), null);
  assert.equal(toSolar({ day: 30, month: 1, year: 2024 }, false), null);
});

test('biên năm xem: đầu năm 1900 (âm 1899) và năm 2215/2220 không vỡ; 1898 và 2221 báo ChartError', () => {
  const jan1900 = generateChart({ ...base, dob: '1900-01-15', viewYear: 1900 });
  assert.equal(jan1900.info.lunar.year, 1899);
  const at1899 = withViewYear(jan1900, 1899);
  assert.equal(at1899.info.viewYear, 1899);
  assert.equal(at1899.info.age, 1);

  const late2095 = generateChart({ ...base, dob: '2095-06-15', viewYear: 2095 });
  const at2215 = withViewYear(late2095, 2215);
  assert.equal(at2215.info.viewYear, 2215);
  const at2220 = withViewYear(late2095, 2220);
  assert.equal(at2220.info.viewYear, 2220);

  assert.throws(() => withViewYear(jan1900, 1898), ChartError);
  assert.throws(() => withViewYear(late2095, 2221), ChartError);
  assert.throws(() => generateChart({ ...base, viewYear: 1898 }), ChartError);
  assert.throws(() => generateChart({ ...base, viewYear: 2221 }), ChartError);
});

test('lunar.ts chặn năm trước 1800 và sau 2199 bằng ChartError; ngày/tháng âm sai trả null', () => {
  assert.throws(() => toLunar({ day: 1, month: 1, year: 1799 }), ChartError);
  assert.throws(() => toLunar({ day: 1, month: 1, year: 2200 }), ChartError);
  assert.throws(() => leapMonthOf(1799), ChartError);
  assert.throws(() => leapMonthOf(2200), ChartError);
  assert.throws(() => toSolar({ day: 1, month: 1, year: 1799 }, false), ChartError);
  assert.throws(() => toSolar({ day: 1, month: 1, year: 2200 }, false), ChartError);
  assert.throws(() => toLunar({ day: 31, month: 2, year: 2024 }), ChartError);

  assert.equal(toSolar({ day: 1, month: 0, year: 2024 }, false), null);
  assert.equal(toSolar({ day: 1, month: 13, year: 2024 }, false), null);
  assert.equal(toSolar({ day: 0, month: 5, year: 2024 }, false), null);
  assert.equal(toSolar({ day: 31, month: 5, year: 2024 }, false), null);
});

test('nhiHopOf, giapCungOf và fullRelationsOf khớp 6 cặp Nhị Hợp; relationsOf không đổi hợp đồng', () => {
  assert.deepEqual(relationsOf(6), { tamHop: [10, 2], xungChieu: 0 });
  const pairs: [number, number][] = [
    [0, 1],
    [2, 11],
    [3, 10],
    [4, 9],
    [5, 8],
    [6, 7],
  ];
  for (const [a, b] of pairs) {
    assert.equal(nhiHopOf(a), b, `nhiHop(${a})`);
    assert.equal(nhiHopOf(b), a, `nhiHop(${b})`);
  }
  assert.deepEqual(giapCungOf(0), [11, 1]);
  assert.deepEqual(giapCungOf(11), [10, 0]);
  assert.deepEqual(giapCungOf(6), [5, 7]);
  assert.deepEqual(fullRelationsOf(6), {
    tamHop: [10, 2],
    xungChieu: 0,
    nhiHop: 7,
    giapCung: [5, 7],
  });
});

test('generateChartWithRules: lateZi, leapMonthPolicy split_15 và 3 chế độ khoiVietCanh', () => {
  // 1. Giờ Tý muộn 23h vs 0h
  const tyBase: BirthInput = { name: 'T', dob: '1990-05-15', hour: 'ty', gender: 'Nam giới', viewYear: 2026 };
  const tyNextDay23 = generateChartWithRules(tyBase, { lateZi: 'next_day', birthHour24: 23 });
  const tySameDay0 = generateChartWithRules(tyBase, { lateZi: 'next_day', birthHour24: 0 });
  const tyMay16 = generateChart({ ...tyBase, dob: '1990-05-16' });
  assert.deepEqual(tyNextDay23.info.solar, { day: 16, month: 5, year: 1990 });
  assert.deepEqual(tyNextDay23, tyMay16);
  assert.deepEqual(tySameDay0.info.solar, { day: 15, month: 5, year: 1990 });
  assert.deepEqual(tySameDay0, generateChart(tyBase));

  // 2. Tháng nhuận 2/2023: ngày 14 (2023-04-04) giữ nguyên vs ngày 20 (2023-04-10) sang tháng 3
  const leap14Keep = generateChartWithRules({ ...base, dob: '2023-04-04' }, { leapMonthPolicy: 'keep_month' });
  const leap14Split = generateChartWithRules({ ...base, dob: '2023-04-04' }, { leapMonthPolicy: 'split_15' });
  assert.equal(leap14Keep.info.lunar.leap, true);
  assert.equal(leap14Keep.info.lunar.day, 14);
  assert.deepEqual(leap14Split, leap14Keep);

  const leap20Keep = generateChartWithRules({ ...base, dob: '2023-04-10' }, { leapMonthPolicy: 'keep_month' });
  const leap20Split = generateChartWithRules({ ...base, dob: '2023-04-10' }, { leapMonthPolicy: 'split_15' });
  assert.equal(leap20Keep.info.lunar.leap, true);
  assert.equal(leap20Keep.info.lunar.day, 20);
  const menhKeep = leap20Keep.palaces.find((p) => p.name === 'Mệnh')!.branch;
  const menhSplit = leap20Split.palaces.find((p) => p.name === 'Mệnh')!.branch;
  assert.equal(menhSplit, (menhKeep + 1) % 12);

  // 3. Cả 3 chế độ khoiVietCanh trên năm sinh Canh (1990) và năm xem Canh (2020)
  const canhInput: BirthInput = { ...base, dob: '1990-05-15', viewYear: 2020 };
  const findNatal = (c: ReturnType<typeof generateChart>, starName: string) =>
    c.palaces.find((p) => p.goodStars.some((s) => s.name === starName))!.branch;
  const findAnnual = (c: ReturnType<typeof generateChart>, starName: string) =>
    c.palaces.find((p) => p.annualStars.some((s) => s.name === starName))!.branch;

  const modeDefault = generateChartWithRules(canhInput, { khoiVietCanh: 'ngo_dan_natal_suu_mui_annual' });
  assert.deepEqual([findNatal(modeDefault, 'Thiên Khôi'), findNatal(modeDefault, 'Thiên Việt')], [6, 2]);
  assert.deepEqual([findAnnual(modeDefault, 'L.Thiên Khôi'), findAnnual(modeDefault, 'L.Thiên Việt')], [1, 7]);

  const modeNgoDan = generateChartWithRules(canhInput, { khoiVietCanh: 'ngo_dan' });
  assert.deepEqual([findNatal(modeNgoDan, 'Thiên Khôi'), findNatal(modeNgoDan, 'Thiên Việt')], [6, 2]);
  assert.deepEqual([findAnnual(modeNgoDan, 'L.Thiên Khôi'), findAnnual(modeNgoDan, 'L.Thiên Việt')], [6, 2]);

  const modeSuuMui = generateChartWithRules(canhInput, { khoiVietCanh: 'suu_mui' });
  assert.deepEqual([findNatal(modeSuuMui, 'Thiên Khôi'), findNatal(modeSuuMui, 'Thiên Việt')], [1, 7]);
  assert.deepEqual([findAnnual(modeSuuMui, 'L.Thiên Khôi'), findAnnual(modeSuuMui, 'L.Thiên Việt')], [1, 7]);
});

test('hồi quy v2.1.0: Văn Tinh can Nhâm tại Dần (2) và Đà La tuổi Đinh/Kỷ tại Tỵ (5) là Hãm (H)', () => {
  const nham = generateChart({ ...base, dob: '1992-06-15' });
  assert.ok(nham.info.yearCanChi.startsWith('Nhâm '));
  assert.ok(nham.palaces[2].goodStars.some((s) => s.name === 'Văn Tinh' && s.element === 'hoa'));
  assert.ok(!nham.palaces[9].goodStars.some((s) => s.name === 'Văn Tinh'));

  for (const dob of ['1987-06-15', '1989-06-15']) {
    const chart = generateChart({ ...base, dob });
    const daLa = chart.palaces[5].badStars.find((s) => s.name === 'Đà La');
    assert.ok(daLa, `${dob} phải có Đà La ở Tỵ (5)`);
    assert.equal(daLa.status, 'H', `${dob} Đà La tại Tỵ phải là Hãm (H)`);
  }

  // Kiểm chứng Đà La tại Tứ Mộ (tuổi Giáp 1984: Lộc Tồn Dần → Đà La Sửu = 1) vẫn là Đắc (Đ)
  const giap = generateChart({ ...base, dob: '1984-06-15' });
  const daLaSuu = giap.palaces[1].badStars.find((s) => s.name === 'Đà La');
  assert.ok(daLaSuu);
  assert.equal(daLaSuu.status, 'Đ');
});

test('toàn vẹn TUVI_RULESET: phiên bản, 15 ruleId duy nhất, đầy đủ formula và sources', () => {
  assert.equal(RULESET_VERSION, 'vn-thai-thu-lang-2.2.0');
  assert.equal(TUVI_RULESET.length, 15);
  const ids = new Set(TUVI_RULESET.map((r) => r.id));
  assert.equal(ids.size, 15);
  for (const rule of TUVI_RULESET) {
    assert.ok(rule.formula.trim().length > 10, `${rule.id} thiếu formula`);
    assert.ok(rule.sources.length > 0 && rule.sources.every((s) => s.trim().length > 0), `${rule.id} thiếu sources`);
    assert.equal(getRuleById(rule.id), rule);
  }
  const summary = getRulesetSummary();
  assert.equal(summary.version, RULESET_VERSION);
  assert.equal(summary.totalRules, 15);
});

test('tùy chọn v2.2.0: calendarSource astronomical_utc7, menhChuMode và thanChuMode', () => {
  // 2054-05-07: bảng lịch sử @dqcai/vn-lunar trả 1/4/2054; thuần Meeus Ch. 49 UTC+7 trả 30/3/2054 (Sóc 00:00:23 UTC+7 ngày 08/05)
  const c2054Almanac = generateChartWithRules({ name: 'A', dob: '2054-05-07', hour: 'ty', gender: 'Nam giới', viewYear: 2054 });
  const c2054Astro = generateChartWithRules(
    { name: 'A', dob: '2054-05-07', hour: 'ty', gender: 'Nam giới', viewYear: 2054 },
    { calendarSource: 'astronomical_utc7' },
  );
  assert.deepEqual(c2054Almanac.info.lunar, { day: 1, month: 4, year: 2054, leap: false });
  assert.deepEqual(c2054Astro.info.lunar, { day: 30, month: 3, year: 2054, leap: false });

  // 1905-11-26: tiền 1968 @dqcai/vn-lunar dùng UTC+8 (30/10/1905); astronomical_utc7 dùng UTC+7 (1/11/1905)
  const c1905Almanac = generateChartWithRules({ name: 'B', dob: '1905-11-26', hour: 'ty', gender: 'Nam giới', viewYear: 1990 });
  const c1905Astro = generateChartWithRules(
    { name: 'B', dob: '1905-11-26', hour: 'ty', gender: 'Nam giới', viewYear: 1990 },
    { calendarSource: 'astronomical_utc7' },
  );
  assert.deepEqual(c1905Almanac.info.lunar, { day: 30, month: 10, year: 1905, leap: false });
  assert.deepEqual(c1905Astro.info.lunar, { day: 1, month: 11, year: 1905, leap: false });

  // menhChuMode: 1987 Đinh Mão (chi năm Mão = 3); chọn hour sao cho cung Mệnh khác Mão để phân biệt 3 chế độ
  const d1987 = { name: 'C', dob: '1987-06-15', hour: 'thin' as const, gender: 'Nam giới' as const, viewYear: 2026 };
  const mcDefault = generateChartWithRules(d1987);
  const mcYearKhuc = generateChartWithRules(d1987, { menhChuMode: 'year_branch_khuc' });
  const mcMenhKhuc = generateChartWithRules(d1987, { menhChuMode: 'menh_branch_khuc' });
  assert.equal(mcDefault.info.menhChu, 'Văn Xương');
  assert.equal(mcYearKhuc.info.menhChu, 'Văn Khúc');
  const menhBranch1987 = mcDefault.palaces.find((p) => p.name === 'Mệnh')!.branch;
  assert.notEqual(menhBranch1987, 3);
  assert.notEqual(mcMenhKhuc.info.menhChu, 'Văn Khúc');

  // thanChuMode: 1984 Giáp Tý (chi năm Tý = 0)
  const d1984 = { name: 'D', dob: '1984-06-15', hour: 'thin' as const, gender: 'Nam giới' as const, viewYear: 2026 };
  assert.equal(generateChartWithRules(d1984).info.thanChu, 'Hỏa Tinh');
  assert.equal(generateChartWithRules(d1984, { thanChuMode: 'ty_hoa' }).info.thanChu, 'Hỏa Tinh');
  assert.equal(generateChartWithRules(d1984, { thanChuMode: 'ty_linh' }).info.thanChu, 'Linh Tinh');
});
