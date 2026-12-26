import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compliance, consistency, detailClaims, grounding, proseClaims, speed, total } from '../../scripts/benchmarkScore';
import { generateChart } from '../../src/core/chart';
import { SAMPLE, toBirth } from '../../src/services/profiles';

const chart = generateChart(toBirth(SAMPLE, 2026));

test('điểm khớp dữ liệu bắt cả căn cứ sai lẫn câu kể sai', () => {
  assert.deepEqual(proseClaims(chart, 'Thiên Cơ tại cung Mệnh. Thiên Cơ (Đắc) ở Quan Lộc.'), { ok: 1, wrong: ['Thiên Cơ (Đắc) ở Quan Lộc'] });
  assert.deepEqual(proseClaims(chart, 'Lưu Thái Tuế tại cung Mệnh, L.Thái Tuế ở Mệnh'), { ok: 0, wrong: [] });
  assert.equal(grounding(chart, '[[Thiên Cơ|Mệnh]] [[Triệt|Thiên Di]]', 2).score, 100);
  assert.equal(grounding(chart, '[[Thiên Cơ|Mệnh]] [[Thiên Cơ|Tài Bạch]]', 2).score, 50);
  assert.equal(grounding(chart, '[[Thiên Cơ|Mệnh]]', 4).score, 25);
  assert.equal(grounding(chart, 'Không có gì', 4).score, 0);
});

test('điểm khớp dữ liệu bắt sai độ sáng và sai cung Thân', () => {
  assert.deepEqual(detailClaims(chart, 'Thiên Cơ (Đắc), **Thiên Cơ** hãm địa. Thân cư Tài Bạch, Thân cư tại cung Huynh Đệ.'), {
    ok: 2, wrong: ['Thiên Cơ hãm địa (đúng: đắc)', 'Thân cư tại cung Huynh Đệ (đúng: Tài Bạch)'],
  });
});

test('điểm tuân thủ, nhất quán, tốc độ và tổng', () => {
  const words = 'người này thường được hiểu là điềm đạm '.repeat(12);
  assert.equal(compliance(`## Tóm lược\n${words}`, ['Tóm lược'], [80, 120]).score, 100);
  assert.deepEqual(compliance(`${words} chắc chắn sẽ giàu, 90%`, ['Tóm lược'], [80, 120]).issues, ['thiếu mục Tóm lược', 'phần trăm', 'khẳng định chắc chắn']);
  assert.equal(compliance('only english words in this answer which is long enough to count', [], [1, 9]).score, 0);
  assert.equal(consistency(chart, ['[[Thiên Cơ|Mệnh]]', '[[Thiên Cơ|Mệnh]] [[Triệt|Thiên Di]]']), 50);
  assert.equal(consistency(chart, ['một bài']), null);
  assert.equal(speed({ text: 'x'.repeat(800), firstMs: 1000, totalMs: 2000 }), 100);
  assert.equal(total({ vietnamese: null, grounding: 100, consistency: 100, speed: 100 }), null);
  assert.equal(Math.round(total({ vietnamese: 100, grounding: 100, consistency: 100, speed: 100 })!), 100);
});
