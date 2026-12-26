import assert from 'node:assert/strict';
import { test } from 'node:test';
import { generateChart } from '../../src/core/chart';
import { citationsIn, linkCitations } from '../../src/core/citations';
import { DEEP_TOPICS, SELF_TOPICS, readingKey, resolveReading } from '../../src/core/readings';
import { MAX_READINGS, SAMPLE, readReadings, toBirth, trimReadings } from '../../src/services/profiles';

const chart = generateChart(toBirth(SAMPLE, 2026));

test('căn cứ của AI được đối chiếu với đúng cung trong lá số', () => {
  const branches = citationsIn(chart, '[[Thiên Cơ|Mệnh]] [[thiên cơ|Cung Mệnh]] [[Thiên Cơ|Quan Lộc]] [[Sao Lạ|Mệnh]] [[Triệt|Thiên Di]] [[Lưu Bạch Hổ|Phụ Mẫu]] [[Thiên Cơ|Cung Lạ]]').map((c) => c.branch);
  assert.deepEqual(branches, [1, 1, null, null, 7, 2, null]);
});

test('mọi sao trong lá số đều được công nhận khi AI dẫn đúng cung', () => {
  for (const p of chart.palaces) {
    for (const s of [...p.mainStars, ...p.goodStars, ...p.badStars, ...p.annualStars]) {
      assert.equal(citationsIn(chart, `[[${s.name}|${p.name}]]`)[0].branch, p.branch, `${s.name} ${p.name}`);
    }
  }
});

test('căn cứ thành liên kết; phần đang viết dở được giấu', () => {
  assert.equal(linkCitations(chart, 'a [[Thiên Cơ|Mệnh]] b [[X|Mệnh]] c [[Thiên'), 'a [Thiên Cơ · Mệnh](#cung-1) b [X · Mệnh](#sai) c ');
});

test('danh mục luận giải: id không trùng, chủ đề nào cũng mở được, id lạ bị từ chối', () => {
  const name = (id: string) => chart.palaces.find((p) => p.id === id)!.name;
  assert.equal(new Set(SELF_TOPICS.map((t) => t.id)).size, SELF_TOPICS.length);
  assert.equal(new Set(DEEP_TOPICS.map((t) => t.id)).size, DEEP_TOPICS.length);
  for (const t of SELF_TOPICS) assert.ok(resolveReading({ kind: 'self', topic: t.id }, 2026, name)!.questions.every((q) => !q.includes('{')));
  for (const t of DEEP_TOPICS) t.questions.forEach((_, i) => assert.ok(resolveReading({ kind: 'deep', topic: `${t.id}.${i}` }, 2026, name)));
  for (const p of chart.palaces) assert.ok(resolveReading({ kind: 'palace', topic: p.id }, 2026, name));
  for (const topic of ['', 'x', `${DEEP_TOPICS[0].id}.99`, `${DEEP_TOPICS[0].id}.-1`, '__proto__']) assert.equal(resolveReading({ kind: 'deep', topic }, 2026, name), null);
});

test('bài luận của phiên bản trước vẫn đọc được và được đánh dấu là bản cũ', () => {
  const topic = DEEP_TOPICS[0];
  const readings = readReadings({ holistic: 'A', palaces: { [chart.palaces[0].id]: 'B' }, self: { 'tieu-van-2025': 'C' }, deep: { [`${topic.id}-${topic.questions[1]}`]: 'D' } }, 2025, 'lúc');
  const at = (kind: 'holistic' | 'palace' | 'self' | 'deep', t = '') => readings[readingKey({ kind, topic: t }, 2025)];
  assert.deepEqual([at('holistic').text, at('palace', chart.palaces[0].id).text, at('self', 'tieu-van').text, at('deep', `${topic.id}.1`).text], ['A', 'B', 'C', 'D']);
  assert.ok(at('holistic').legacy);
  assert.deepEqual(readReadings(undefined, 2025, ''), {});
});

test('chỉ giữ số bài luận gần nhất để hồ sơ không quá lớn', () => {
  const many = Object.fromEntries(Array.from({ length: MAX_READINGS + 3 }, (_, i) => [`k${i}`, { text: '', at: new Date(i * 1000).toISOString() }]));
  const { kept, dropped } = trimReadings(many);
  assert.equal(Object.keys(kept).length, MAX_READINGS);
  assert.deepEqual(dropped.sort(), ['k0', 'k1', 'k2']);
});
