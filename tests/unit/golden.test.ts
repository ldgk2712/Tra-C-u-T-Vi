/**
 * So engine mới với 264 lá số chụp từ code cũ (commit 4c8a7e4) trước khi refactor.
 * Mọi khác biệt có chủ đích đều phải khai báo ở đây; phần còn lại phải trùng khớp.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { generateChart, withViewYear } from '../../src/core/chart';
import { canChiOf } from '../../src/core/analysis';
import { formatDate } from '../../src/core/lunar';
import type { Chart, HourKey, Gender, Palace, Star } from '../../src/core/types';

interface OldPalace {
  canChi: string; name: string; age: string; isThan: boolean; isTuan: boolean; isTriet: boolean;
  mainStars: string[]; goodStars: string[]; badStars: string[]; annualStars: string[];
}
interface Golden {
  input: { name: string; dob: string; hour: HourKey; gender: Gender; viewYear: string };
  nextYear: number;
  chart: { central: Record<string, string>; palaces: Record<string, OldPalace> };
  next: { central: Record<string, string>; annual: Record<string, string[]> };
}

const golden: Golden[] = JSON.parse(readFileSync(new URL('../fixtures/golden-v1.json', import.meta.url), 'utf8'));
const low = (s: string) => s.toLowerCase().replace(/hỉ/g, 'hỷ');
const star = (s: Star) => low(`${s.name}${s.status ? ` (${s.status})` : ''}|${s.element}`);
const run = (g: Golden) => generateChart({ ...g.input, viewYear: Number(g.input.viewYear) });
const each = (fn: (g: Golden, chart: Chart) => void) => {
  for (const g of golden) {
    try { fn(g, run(g)); } catch (error) { (error as Error).message = `${JSON.stringify(g.input)}\n${(error as Error).message}`; throw error; }
  }
};

test('bộ mẫu đủ lớn và không chứa lá số thay thế', () => {
  assert.equal(golden.length, 264);
  assert.ok(golden.every((g) => !g.chart.central.isMock));
});

test('vị trí, ngũ hành, độ sáng của sao bản mệnh không đổi (trừ 2 bản vá v2.1.0: Văn Tinh can Nhâm và Đà La tại Tỵ)', () => {
  let movedVanTinh = 0;
  let fixedDaLa = 0;
  each((g, chart) => {
    const isNham = chart.info.yearCanChi.startsWith('Nhâm ');
    const isDinhOrKy = chart.info.yearCanChi.startsWith('Đinh ') || chart.info.yearCanChi.startsWith('Kỷ ');
    chart.palaces.forEach((p) => {
      const old = g.chart.palaces[p.id];
      for (const group of ['mainStars', 'goodStars', 'badStars'] as const) {
        const now = p[group].map(star);
        let expected = old[group].map(low);

        // Bản vá v2.1.0: Văn Tinh can Nhâm chuyển từ Dậu (9) sang Dần (2) theo Lộc Tồn + 3.
        if (isNham && group === 'goodStars' && p.id === 'dau') {
          assert.ok(expected.includes('văn tinh|hoa'), 'mẫu cũ can Nhâm phải có Văn Tinh ở Dậu');
          assert.ok(!now.includes('văn tinh|hoa'), 'bản mới can Nhâm không còn Văn Tinh ở Dậu');
          expected = expected.filter((s) => s !== 'văn tinh|hoa');
        }
        if (isNham && group === 'goodStars' && p.id === 'dan') {
          assert.ok(!expected.includes('văn tinh|hoa'), 'mẫu cũ can Nhâm chưa có Văn Tinh ở Dần');
          assert.ok(now.includes('văn tinh|hoa'), 'bản mới can Nhâm phải có Văn Tinh ở Dần');
          expected = [...expected, 'văn tinh|hoa'];
          movedVanTinh++;
        }

        // Bản vá v2.1.0: Đà La chỉ Đắc tại Tứ Mộ; tuổi Đinh/Kỷ tại Tỵ (5) là Hãm (H).
        if (isDinhOrKy && group === 'badStars' && p.id === 'ty') {
          assert.ok(expected.includes('đà la (đ)|kim'), 'mẫu cũ Đinh/Kỷ gán nhầm Đà La (Đ) tại Tỵ');
          assert.ok(now.includes('đà la (h)|kim'), 'bản mới Đinh/Kỷ sửa thành Đà La (H) tại Tỵ');
          expected = expected.map((s) => (s === 'đà la (đ)|kim' ? 'đà la (h)|kim' : s));
          fixedDaLa++;
        }

        assert.deepEqual(now, expected, `${p.id}.${group}`);
      }
    });
  });
  assert.equal(movedVanTinh, 16);
  assert.equal(fixedDaLa, 40);
});

test('tên cung, Thân, Tuần, Triệt và Đại Vận không đổi', () => {
  each((g, chart) => chart.palaces.forEach((p: Palace) => {
    const old = g.chart.palaces[p.id];
    assert.equal(low(p.name), old.name === 'DI' ? 'thiên di' : low(old.name));
    assert.deepEqual([p.isThan, p.isTuan, p.isTriet], [old.isThan, old.isTuan, old.isTriet]);
    assert.equal(String(p.daiVanStart), old.age);
  }));
});

test('Can Chi, Mệnh, Cục, tuổi và quan hệ Mệnh – Cục không đổi', () => {
  each((g, { info }) => {
    const old = g.chart.central;
    assert.equal(info.yearCanChi, old.birthYearCanChi);
    assert.equal(info.viewYearCanChi, old.viewYearCanChi);
    assert.equal(String(info.age), old.age);
    assert.equal(info.amDuong, old.amDuong);
    assert.equal(info.amDuongLy, old.amDuongNghichLy);
    assert.equal(low(info.menh), low(old.menh));
    assert.equal(low(info.cuc), low(old.cuc));
    assert.equal(info.cucMenhRelation, old.cucMenhRelation);
    assert.equal(low(info.menhChu), low(old.menhChu));
    assert.equal(low(info.thanChu), low(old.thanChu));
    assert.equal(formatDate(info.solar), g.input.dob.split('-').reverse().join('/'));
    assert.ok(old.lunarDayCanChi.endsWith(` ${info.dayCanChi}`) && old.lunarDayCanChi.startsWith(`(${info.lunar.day})`));
  });
});

test('Can Chi tháng và giờ: chỉ điền chỗ code cũ bỏ trống (can Kỷ, Quý)', () => {
  let filled = 0;
  each((g, { info }) => {
    const [, month, monthCanChi] = /^\((\d+)\) ?(.*)$/.exec(g.chart.central.lunarMonthCanChi)!;
    assert.equal(info.lunar.month, Number(month));
    const spell = (s: string) => low(s).replace('kỹ', 'kỷ').replace('quí', 'quý').replace(/\btí$/, 'tý').replace('sữu', 'sửu').replace(/tị$/, 'tỵ').replace(/tí$/, 'tý');
    if (monthCanChi) assert.equal(low(info.monthCanChi), spell(monthCanChi));
    else { filled++; assert.match(info.yearCanChi, /^(Kỷ|Quý)/); }
    const hour = spell(g.chart.central.birthHourCanChi);
    if (hour.includes(' ')) assert.equal(low(info.hourCanChi), hour);
    else { filled++; assert.match(info.dayCanChi, /^(Kỷ|Quý)/); assert.ok(low(info.hourCanChi).endsWith(hour)); }
  });
  assert.ok(filled > 0);
});

test('sao lưu: chỉ Lưu Bạch Hổ đổi chỗ (đã duyệt 26/12/2026) và các năm từng bị bỏ trống nay có đủ', () => {
  // Code cũ so 'Kỷ' với 'Kỹ', 'Tý' với 'Tí'… nên bỏ trống toàn bộ sao lưu ở các năm này (2020, 2021, 2023, 2025, 2029…).
  const wasBlank = /^(Kỷ|Quý) | (Tý|Sửu|Tỵ)$/;
  let compared = 0;
  const check = (chart: Chart, old: (id: string) => string[]) => {
    assert.equal(chart.palaces.flatMap((p) => p.annualStars).length, 11);
    if (wasBlank.test(chart.info.viewYearCanChi)) {
      assert.ok(chart.palaces.every((p) => old(p.id).length === 0));
      return;
    }
    compared++;
    for (const p of chart.palaces) {
      const now = p.annualStars.map((s) => s.name).filter((n) => n !== 'L.Bạch Hổ').sort();
      const before = old(p.id).map((s) => s.split('|')[0]).filter((n) => n !== 'L.Bạch Hổ').sort();
      assert.deepEqual(now, before, p.id);
    }
    const at = (name: string) => chart.palaces.find((p) => p.annualStars.some((s) => s.name === name))!.branch;
    assert.equal(at('L.Bạch Hổ'), (at('L.Tang Môn') + 6) % 12);
  };
  each((g, chart) => {
    check(chart, (id) => g.chart.palaces[id].annualStars);
    const next = withViewYear(chart, g.nextYear);
    check(next, (id) => g.next.annual[id]);
    assert.equal(String(next.info.age), g.next.central.age);
    assert.equal(next.info.viewYearCanChi, g.next.central.viewYearCanChi);
  });
  assert.ok(compared > 200);
});

test('địa chi cung không đổi; can cung theo ngũ hổ độn (đã duyệt 26/12/2026)', () => {
  const danStem: Record<string, string> = {
    'Giáp': 'Bính', 'Kỷ': 'Bính', 'Ất': 'Mậu', 'Canh': 'Mậu', 'Bính': 'Canh', 'Tân': 'Canh',
    'Đinh': 'Nhâm', 'Nhâm': 'Nhâm', 'Mậu': 'Giáp', 'Quý': 'Giáp',
  };
  each((g, chart) => {
    assert.equal(chart.palaces[2].stem, danStem[chart.info.yearCanChi.split(' ')[0]]);
    assert.equal(chart.palaces[0].stem, chart.palaces[2].stem);
    chart.palaces.forEach((p) => assert.equal(canChiOf(p).split(' ')[1].toLowerCase(),
      g.chart.palaces[p.id].canChi.split('.')[1].toLowerCase().replace('tí', 'tý').replace('sữu', 'sửu').replace('tị', 'tỵ')));
  });
});
