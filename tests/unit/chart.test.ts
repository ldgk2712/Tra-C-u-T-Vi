import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { generateLaSo } from 'tuvi-neo';
import { currentDaiVan, daiVanTimeline, elementCounts, relationsOf, tamPhuongTuChinh, tieuHanPalace } from '../../src/core/analysis';
import { ChartError, generateChart, withViewYear } from '../../src/core/chart';
import { HOURS } from '../../src/core/constants';
import { leapMonthOf, toIso, toLunar, toSolar } from '../../src/core/lunar';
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
