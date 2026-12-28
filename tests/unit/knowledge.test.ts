import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ChartError, generateChart } from '../../src/core/chart';
import { checkCitation, citationsIn } from '../../src/core/citations';
import { HOURS, PALACE_TOPICS } from '../../src/core/constants';
import {
  analyzeAnnual,
  analyzeDecade,
  analyzeYearlyRange,
  filterProfiles,
  inspectPalace,
  inspectStarInChart,
  inspectTopicPalaces,
  reconcileProfileUpdate,
  validateProfileInput,
} from '../../src/core/domain';
import { verifyReadingGrounding } from '../../src/core/grounding';
import {
  PALACE_KNOWLEDGE,
  PATTERN_CATALOG,
  STAR_KNOWLEDGE,
  TOPIC_CATALOG,
  detectPatterns,
  findPalaceKnowledge,
  findStarKnowledge,
  findTopic,
  listKnowledgeCatalog,
  searchKnowledge,
} from '../../src/core/knowledge';
import { toIso } from '../../src/core/lunar';
import { readingKey } from '../../src/core/readings';
import { RULESET_VERSION, TUVI_RULESET } from '../../src/core/rules';
import type { BirthInput, Chart } from '../../src/core/types';
import { LEGACY_DEEP_QUESTIONS, readReadings, type Profile } from '../../src/services/profiles';

const base: BirthInput = { name: 'Mẫu', dob: '1990-05-15', hour: 'thin', gender: 'Nam giới', viewYear: 2026 };
const validRuleIds = new Set(TUVI_RULESET.map((r) => r.id));

function diverseCharts(count: number): Chart[] {
  const charts: Chart[] = [];
  for (let i = 0; i < count; i++) {
    const year = 1910 + ((i * 11) % 160);
    const month = (i % 12) + 1;
    const day = ((i * 5) % 28) + 1;
    const hour = HOURS[i % 12].key;
    const gender = i % 2 === 0 ? 'Nam giới' : 'Nữ giới';
    const viewYear = 1995 + (i % 60);
    charts.push(generateChart({ name: '', dob: toIso({ year, month, day }), hour, gender, viewYear }));
  }
  return charts;
}

test('độ phủ 100% kho sao: mọi sao trên 500 lá số đa dạng đều tra được qua findStarKnowledge', () => {
  const charts = diverseCharts(500);
  const unresolved = new Set<string>();
  const seen = new Set<string>();

  for (const chart of charts) {
    for (const p of chart.palaces) {
      for (const s of [...p.mainStars, ...p.goodStars, ...p.badStars, ...p.annualStars]) {
        seen.add(s.name);
        if (!findStarKnowledge(s.name)) unresolved.add(s.name);
      }
      seen.add(p.trangSinh);
      if (!findStarKnowledge(p.trangSinh)) unresolved.add(p.trangSinh);
    }
  }

  assert.deepEqual([...unresolved], [], `Sao chưa có trong STAR_KNOWLEDGE: ${[...unresolved].join(', ')}`);
  assert.ok(seen.size >= 110, `Kỳ vọng thấy ít nhất 110 tên sao khác nhau, thực tế: ${seen.size}`);
});

test('đủ 12 cung + Thân, đủ 23 cách cục, mọi mục tri thức có ruleId hợp lệ và source không rỗng', () => {
  const expectedPalaces = [...Object.keys(PALACE_TOPICS), 'Thân'];
  assert.equal(PALACE_KNOWLEDGE.length, 13);
  for (const name of expectedPalaces) {
    const k = findPalaceKnowledge(name);
    assert.ok(k, `Thiếu kiến thức cung ${name}`);
    assert.ok(validRuleIds.has(k.ruleId), `Palace ${name} có ruleId lạ: ${k.ruleId}`);
    assert.ok(k.source.trim().length > 0, `Palace ${name} thiếu source`);
    assert.ok(k.beginner.trim().length > 20 && k.advanced.trim().length > 20);
  }

  assert.equal(PATTERN_CATALOG.length, 23);
  assert.equal(new Set(PATTERN_CATALOG.map((p) => p.id)).size, 23);
  for (const p of PATTERN_CATALOG) {
    assert.ok(validRuleIds.has(p.ruleId), `Pattern ${p.id} có ruleId lạ: ${p.ruleId}`);
    assert.ok(p.source.trim().length > 0, `Pattern ${p.id} thiếu source`);
    assert.ok(p.beginner.trim().length > 20 && p.advanced.trim().length > 20);
  }

  assert.equal(new Set(STAR_KNOWLEDGE.map((s) => s.slug)).size, STAR_KNOWLEDGE.length);
  for (const s of STAR_KNOWLEDGE) {
    assert.ok(validRuleIds.has(s.ruleId), `Star ${s.name} có ruleId lạ: ${s.ruleId}`);
    assert.ok(s.source.trim().length > 0, `Star ${s.name} thiếu source`);
    assert.ok(s.beginner.trim().length > 15 && s.advanced.trim().length > 15);
  }

  assert.ok(TOPIC_CATALOG.length >= 6);
  for (const t of TOPIC_CATALOG) {
    assert.ok(validRuleIds.has(t.ruleId), `Topic ${t.id} có ruleId lạ: ${t.ruleId}`);
    assert.ok(t.source.trim().length > 0, `Topic ${t.id} thiếu source`);
    assert.equal(findTopic(t.id), t);
  }

  const catalog = listKnowledgeCatalog();
  assert.equal(catalog.counts.stars, STAR_KNOWLEDGE.length);
  assert.equal(catalog.counts.palaces, 13);
  assert.equal(catalog.counts.patterns, 23);
  assert.equal(catalog.counts.topics, TOPIC_CATALOG.length);
  assert.ok(searchKnowledge({ category: 'star', query: 'Thiên Cơ', level: 'advanced' }).length >= 1);
});

test('không có điểm số vận mệnh, chỉ số năng lượng hay phần trăm trong kho tri thức và kết quả nhận diện cách cục', () => {
  const forbidden = /\b\d+\s*(?:%|\/\s*100|\/\s*10|điểm\b)|chỉ số năng lượng|điểm vận mệnh|xác suất/iu;
  const checkText = (label: string, value: string) => {
    assert.doesNotMatch(value, forbidden, `${label} vi phạm nguyên tắc không chấm điểm: ${value}`);
  };

  for (const s of STAR_KNOWLEDGE) {
    checkText(`star:${s.slug}.nature`, s.nature);
    checkText(`star:${s.slug}.beginner`, s.beginner);
    checkText(`star:${s.slug}.advanced`, s.advanced);
  }
  for (const p of PALACE_KNOWLEDGE) {
    checkText(`palace:${p.slug}.beginner`, p.beginner);
    checkText(`palace:${p.slug}.advanced`, p.advanced);
  }
  for (const pat of PATTERN_CATALOG) {
    checkText(`pattern:${pat.id}.beginner`, pat.beginner);
    checkText(`pattern:${pat.id}.advanced`, pat.advanced);
  }
  for (const t of TOPIC_CATALOG) {
    checkText(`topic:${t.id}.beginner`, t.methodology.beginner);
    checkText(`topic:${t.id}.advanced`, t.methodology.advanced);
  }

  for (const chart of diverseCharts(60)) {
    for (const level of ['beginner', 'advanced'] as const) {
      for (const detected of detectPatterns(chart, { level })) {
        checkText(`detected:${detected.id}.meaning`, detected.meaning);
        for (const c of detected.conditionsMet) checkText(`detected:${detected.id}.cond`, c);
        for (const m of detected.modifiers) checkText(`detected:${detected.id}.mod`, m);
      }
    }
  }
});

test('100% căn cứ (evidence) của detectPatterns đều khớp checkCitation(chart, star, palace).branch === branch', () => {
  const charts = diverseCharts(120);
  let totalPatterns = 0;
  let totalEvidence = 0;
  const seenPatternIds = new Set<string>();

  for (const chart of charts) {
    const patterns = detectPatterns(chart, { level: 'advanced' });
    totalPatterns += patterns.length;
    for (const pat of patterns) {
      seenPatternIds.add(pat.id);
      assert.ok(pat.evidence.length > 0, `Cách cục ${pat.id} không có evidence`);
      assert.ok(validRuleIds.has(pat.ruleId));
      for (const e of pat.evidence) {
        totalEvidence++;
        const cited = checkCitation(chart, e.star, e.palace);
        assert.equal(
          cited.branch,
          e.branch,
          `Evidence sai ở ${pat.id}: [[${e.star}|${e.palace}]] kỳ vọng chi ${e.branch}, checkCitation trả ${cited.branch}`,
        );
      }
    }
  }

  assert.ok(totalPatterns > 100);
  assert.ok(totalEvidence > 250);
  assert.ok(seenPatternIds.size >= 15, `Kỳ vọng thấy đa dạng cách cục trên 120 lá số, thực tế: ${seenPatternIds.size}`);
});

test('domain.ts: validateProfileInput, reconcileProfileUpdate và filterProfiles không dấu', () => {
  assert.deepEqual(validateProfileInput({ name: 'Nguyễn An', dob: '15/05/1990', hour: 'thin', gender: 'Nam giới' }), {
    valid: true,
    normalizedDob: '1990-05-15',
  });
  assert.equal(validateProfileInput({ name: '  ', dob: '1990-05-15', hour: 'thin', gender: 'Nam giới' }).valid, false);
  assert.equal(validateProfileInput({ name: 'A', dob: '1990-02-30', hour: 'thin', gender: 'Nam giới' }).valid, false);
  assert.equal(validateProfileInput({ name: 'A', dob: '1990-05-15', hour: 'bad' as BirthInput['hour'], gender: 'Nam giới' }).valid, false);

  const existing: Profile = {
    id: 'p1',
    source: 'local',
    name: 'Trần Minh Anh',
    dob: '1990-05-15',
    hour: 'thin',
    gender: 'Nam giới',
    createdAt: '2026-01-01T00:00:00Z',
    readings: { '2026:holistic': { text: 'Luận giải cũ', at: '2026-01-01T00:00:00Z' } },
  };

  // Đổi tên giữ nguyên ngày giờ sinh → giữ bài luận
  const nameOnly = reconcileProfileUpdate(existing, {
    name: 'Trần Quốc Bảo',
    dob: '15/05/1990',
    hour: 'thin',
    gender: 'Nam giới',
  });
  assert.equal(nameOnly.birthChanged, false);
  assert.equal(nameOnly.clearedReadings, 0);
  assert.equal(nameOnly.profile.name, 'Trần Quốc Bảo');
  assert.equal(Object.keys(nameOnly.profile.readings).length, 1);

  // Đổi giờ sinh → xóa bài luận cũ
  const birthChanged = reconcileProfileUpdate(existing, {
    name: 'Trần Minh Anh',
    dob: '1990-05-15',
    hour: 'ngo',
    gender: 'Nam giới',
  });
  assert.equal(birthChanged.birthChanged, true);
  assert.equal(birthChanged.clearedReadings, 1);
  assert.deepEqual(birthChanged.profile.readings, {});

  const list: Profile[] = [
    existing,
    { ...existing, id: 'p2', name: 'Lê Thị Điệp', dob: '1995-11-20', hour: 'dau', gender: 'Nữ giới' },
  ];
  assert.deepEqual(filterProfiles(list, 'tran minh').map((p) => p.id), ['p1']);
  assert.deepEqual(filterProfiles(list, 'le thi diep').map((p) => p.id), ['p2']);
  assert.deepEqual(filterProfiles(list, 'dau').map((p) => p.id), ['p2']);
  assert.deepEqual(filterProfiles(list, '  ').map((p) => p.id), ['p1', 'p2']);
});

test('domain.ts: inspectPalace (beginner/advanced, Vô Chính Diệu, Nhị hợp, Giáp cung, Phi tinh), inspectStarInChart, inspectTopicPalaces', () => {
  const chart = generateChart(base);
  const vcdChart = diverseCharts(20).find((c) => c.palaces.some((p) => p.mainStars.length === 0))!;
  assert.ok(vcdChart, 'Phải tìm được lá số có cung Vô Chính Diệu');
  const vcdPalace = vcdChart.palaces.find((p) => p.mainStars.length === 0)!;

  const beg = inspectPalace(chart, 'Mệnh', 'beginner');
  const adv = inspectPalace(chart, 'Mệnh', 'advanced');
  assert.equal(beg.palace.name, 'Mệnh');
  assert.notEqual(beg.knowledge?.meaning, adv.knowledge?.meaning);
  assert.equal(beg.relations.tamHop.length, 2);
  assert.equal(beg.relations.giapCung.length, 2);
  assert.ok(beg.relations.nhiHop.palace);
  assert.equal(beg.flyingTuHoa.length, 4);
  assert.equal(beg.trace.rulesetVersion, RULESET_VERSION);
  assert.ok(beg.trace.ruleIds.length > 0 && beg.trace.sources.length > 0);

  const vcd = inspectPalace(vcdChart, vcdPalace.branch, 'advanced');
  assert.equal(vcd.palace.isVoChinhDieu, true);
  assert.ok(vcd.borrowedMainStars);
  assert.equal(vcd.borrowedMainStars.fromBranch, (vcdPalace.branch + 6) % 12);
  assert.ok(vcd.borrowedMainStars.stars.length > 0);

  const starIns = inspectStarInChart(chart, 'Thiên Cơ', 'advanced');
  assert.equal(starIns.name, 'Thiên Cơ');
  assert.ok(starIns.occurrences.some((o) => o.kind === 'natal' && o.palace === 'Mệnh'));
  assert.ok(starIns.knowledge?.meaning.length);
  assert.equal(starIns.trace.rulesetVersion, RULESET_VERSION);
  assert.throws(() => inspectStarInChart(chart, 'Sao Không Tồn Tại'), ChartError);

  const topicIns = inspectTopicPalaces(chart, 'su-nghiep', 'beginner');
  assert.equal(topicIns.topic.id, 'su-nghiep');
  assert.equal(topicIns.primaryPalaces[0].palace.name, 'Quan Lộc');
  assert.ok(topicIns.secondaryPalaces.length >= 2);
  assert.equal(topicIns.trace.rulesetVersion, RULESET_VERSION);
  assert.throws(() => inspectTopicPalaces(chart, 'chu-de-khong-co'), ChartError);
});

test('domain.ts: analyzeDecade, analyzeAnnual và analyzeYearlyRange (biên 1..20 năm và lỗi)', () => {
  const chart = generateChart(base);

  const decCurrent = analyzeDecade(chart, undefined, 'advanced');
  assert.equal(decCurrent.daiVanTuHoa.length, 4);
  assert.equal(decCurrent.tamPhuongTuChinh.length, 4);
  assert.ok(decCurrent.nhiHop.palace);
  assert.equal(decCurrent.trace.rulesetVersion, RULESET_VERSION);

  const decFirst = analyzeDecade(chart, 1, 'beginner');
  assert.equal(decFirst.order, 1);
  assert.equal(decFirst.governingPalace.name, 'Mệnh');
  assert.throws(() => analyzeDecade(chart, 0), ChartError);
  assert.throws(() => analyzeDecade(chart, 999), ChartError);

  const ann = analyzeAnnual(chart, 2026, 'advanced');
  assert.equal(ann.viewYear, 2026);
  assert.equal(ann.luuNienTuHoa.length, 4);
  assert.equal(ann.daiVanTuHoa.length, 4);
  assert.ok(ann.tieuHan.palace);
  assert.ok(ann.luuThaiTue.palace);
  assert.equal(ann.annualStarsByPalace.reduce((n, p) => n + p.stars.length, 0), 11);
  assert.equal(ann.trace.rulesetVersion, RULESET_VERSION);

  // Quét 20 năm liên tiếp để chắc chắn gặp cả các thế chồng hạn
  const range20 = analyzeYearlyRange(chart, 2020, 2039);
  assert.equal(range20.years.length, 20);
  assert.equal(range20.trace.rulesetVersion, RULESET_VERSION);
  assert.ok(range20.years.some((y) => y.overlaps.length > 0), 'Trong 20 năm phải có ít nhất một thế chồng hạn');

  const range1 = analyzeYearlyRange(chart, 2026, 2026);
  assert.equal(range1.years.length, 1);

  assert.throws(() => analyzeYearlyRange(chart, 2026, 2025), ChartError);
  assert.throws(() => analyzeYearlyRange(chart, 2020, 2040), ChartError);
});

test('citations.ts nâng cao và verifyReadingGrounding', () => {
  const chart = generateChart(base);
  const luuThaiTuePalace = chart.palaces.find((p) => p.annualStars.some((s) => s.name === 'L.Thái Tuế'))!;
  const diPalace = chart.palaces.find((p) => p.name === 'Thiên Di')!;
  const diStar = diPalace.mainStars[0]?.name ?? diPalace.goodStars[0].name;

  // Hỗ trợ khoảng trắng sau L., viết tắt cung Di, bọc markdown **...**
  assert.equal(checkCitation(chart, 'L. Thái Tuế', luuThaiTuePalace.name).branch, luuThaiTuePalace.branch);
  assert.equal(checkCitation(chart, diStar, 'Di').branch, diPalace.branch);
  assert.equal(checkCitation(chart, '**Thiên Cơ**', 'Mệnh').branch, chart.palaces.find((p) => p.name === 'Mệnh')!.branch);

  // Tìm lá số có Thái Dương đóng Thiên Di để kiểm chứng [[Thái Dương|Di]] khớp trực tiếp
  const sunInDiChart = diverseCharts(60).find((c) =>
    c.palaces.some((p) => p.name === 'Thiên Di' && p.mainStars.some((s) => s.name === 'Thái Dương')),
  )!;
  assert.ok(sunInDiChart);
  assert.equal(
    checkCitation(sunInDiChart, 'Thái Dương', 'Di').branch,
    sunInDiChart.palaces.find((p) => p.name === 'Thiên Di')!.branch,
  );
  // Từ chối nghiêm ngặt tên cung không tồn tại
  assert.equal(checkCitation(chart, 'Thiên Cơ', 'Cung Lạ').branch, null);

  const goodText = `Cung Mệnh có Thiên Cơ tọa thủ tại cung Mệnh [[**Thiên Cơ**|Mệnh]], năm xem có [[L. Thái Tuế|${luuThaiTuePalace.name}]], cung đối có [[${diStar}|Di]].`;
  assert.equal(citationsIn(chart, goodText).every((c) => c.branch !== null), true);
  const okReport = verifyReadingGrounding(chart, goodText);
  assert.equal(okReport.valid, true);
  assert.equal(okReport.citations.total, 3);
  assert.equal(okReport.citations.verified, 3);
  assert.deepEqual(okReport.issues, []);

  const badText = 'Cung Mệnh có [[Thiên Cơ|Cung Lạ]]. Tử Vi tọa tại cung Mệnh. Thân cư cung Nô Bộc.';
  const badReport = verifyReadingGrounding(chart, badText);
  assert.equal(badReport.valid, false);
  assert.equal(badReport.citations.wrong.length, 1);
  assert.ok(badReport.prose.wrong.length >= 1);
  assert.ok(badReport.issues.length >= 2);
});

test('LEGACY_DEEP_QUESTIONS giữ tương thích ngược bài luận wealth-redefinition bản v1', () => {
  const legacyQ0 = LEGACY_DEEP_QUESTIONS['wealth-redefinition']?.[0];
  assert.ok(legacyQ0);
  const migrated = readReadings(
    {
      deep: {
        [`wealth-redefinition-${legacyQ0}`]: 'Bài luận tài chính cũ bản v1',
      },
    },
    2026,
    '2025-01-01T00:00:00Z',
  );
  const key = readingKey({ kind: 'deep', topic: 'wealth-redefinition.0' }, 2026);
  assert.deepEqual(migrated[key], {
    text: 'Bài luận tài chính cũ bản v1',
    at: '2025-01-01T00:00:00Z',
    legacy: true,
  });
});
