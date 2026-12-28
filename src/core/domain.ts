import {
  canChiOf,
  currentDaiVan,
  daiVanTimeline,
  fullRelationsOf,
  natalStars,
  tamPhuongTuChinh,
  thanPalace,
  tieuHanPalace,
  type DaiVan,
} from './analysis';
import { BRANCHES, parseCanChi } from './canChi';
import { parseDate, withViewYear } from './chart';
import { STATUS_LABEL, hourOf } from './constants';
import { ChartError } from './errors';
import {
  detectPatterns,
  findPalaceKnowledge,
  findStarKnowledge,
  findTopic,
  type DetectedPattern,
  type KnowledgeLevel,
  type PalaceKnowledge,
  type StarKnowledge,
  type TopicDefinition,
} from './knowledge';
import { RULESET_VERSION, getRuleById } from './rules';
import { hoaLinks, natalHoa, type HoaLink } from './tuHoa';
import type { Chart, Palace, Star } from './types';
import { sameBirth, type Profile, type ProfileInput } from '../services/profiles';

export interface DomainTrace {
  rulesetVersion: string;
  ruleIds: string[];
  sources: string[];
}

const DEFAULT_SOURCE = 'Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang';

function buildTrace(ruleIds: string[]): DomainTrace {
  const uniqueRules = [...new Set(ruleIds.filter((id) => getRuleById(id) !== undefined))];
  const sources = new Set<string>();
  for (const id of uniqueRules) {
    const def = getRuleById(id);
    if (def) {
      for (const s of def.sources) sources.add(s);
    }
  }
  if (sources.size === 0) sources.add(DEFAULT_SOURCE);
  return {
    rulesetVersion: RULESET_VERSION,
    ruleIds: uniqueRules,
    sources: [...sources],
  };
}

const foldSearch = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/\s+/g, ' ');

const pad2 = (n: number) => String(n).padStart(2, '0');

function normalizeIsoDate(dob: string): string {
  const { year, month, day } = parseDate(dob.trim());
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

// ==================== PROFILE VALIDATION & RECONCILIATION ====================

export function validateProfileInput(
  input: ProfileInput,
): { valid: true; normalizedDob: string } | { valid: false; error: string } {
  if (typeof input.name !== 'string' || input.name.trim().length === 0) {
    return { valid: false, error: 'Vui lòng nhập họ tên.' };
  }
  let normalizedDob: string;
  try {
    normalizedDob = normalizeIsoDate(input.dob);
  } catch (err) {
    return { valid: false, error: err instanceof Error ? err.message : 'Ngày sinh chưa hợp lệ.' };
  }
  if (!hourOf(input.hour)) {
    return { valid: false, error: 'Vui lòng chọn giờ sinh.' };
  }
  if (input.gender !== 'Nam giới' && input.gender !== 'Nữ giới') {
    return { valid: false, error: 'Vui lòng chọn giới tính.' };
  }
  return { valid: true, normalizedDob };
}

export function reconcileProfileUpdate(
  existing: Profile,
  patch: ProfileInput,
): { profile: Profile; birthChanged: boolean; clearedReadings: number } {
  const existingDob = (() => {
    try {
      return normalizeIsoDate(existing.dob);
    } catch {
      return existing.dob.trim();
    }
  })();
  const patchDob = (() => {
    try {
      return normalizeIsoDate(patch.dob);
    } catch {
      return patch.dob.trim();
    }
  })();

  const normalizedExisting: ProfileInput = {
    name: existing.name,
    dob: existingDob,
    hour: existing.hour,
    gender: existing.gender,
  };
  const normalizedPatch: ProfileInput = {
    name: patch.name.trim(),
    dob: patchDob,
    hour: patch.hour,
    gender: patch.gender,
  };

  const birthChanged = !sameBirth(normalizedExisting, normalizedPatch);
  const clearedReadings = birthChanged ? Object.keys(existing.readings).length : 0;

  return {
    profile: {
      ...existing,
      name: normalizedPatch.name || existing.name,
      dob: normalizedPatch.dob,
      hour: normalizedPatch.hour,
      gender: normalizedPatch.gender,
      readings: birthChanged ? {} : { ...existing.readings },
    },
    birthChanged,
    clearedReadings,
  };
}

export function filterProfiles(profiles: Profile[], query: string): Profile[] {
  const q = foldSearch(query);
  if (!q) return [...profiles];
  return profiles.filter((p) => {
    const hour = hourOf(p.hour);
    return (
      foldSearch(p.name).includes(q) ||
      foldSearch(p.dob).includes(q) ||
      foldSearch(p.gender).includes(q) ||
      (hour ? foldSearch(hour.branch).includes(q) : false)
    );
  });
}

// ==================== HELPERS ====================

function resolvePalace(chart: Chart, query: string | number): Palace {
  if (typeof query === 'number') {
    if (!Number.isInteger(query) || query < 0 || query > 11) {
      throw new ChartError(`Chỉ số địa chi không hợp lệ: ${query}.`);
    }
    return chart.palaces[query];
  }
  const raw = query.trim();
  if (!raw) throw new ChartError('Vui lòng chọn cung cần xem.');
  if (/^\d+$/.test(raw)) {
    const idx = Number(raw);
    if (idx >= 0 && idx <= 11) return chart.palaces[idx];
  }
  const folded = foldSearch(raw);
  const byId = chart.palaces.find((p) => foldSearch(p.id) === folded);
  if (byId) return byId;
  const byName = chart.palaces.find((p) => foldSearch(p.name) === folded);
  if (byName) return byName;

  const knowledge = findPalaceKnowledge(raw);
  if (knowledge) {
    if (knowledge.slug === 'than') return thanPalace(chart);
    const match = chart.palaces.find((p) => p.name === knowledge.name);
    if (match) return match;
  }

  const branchIdx = BRANCHES.findIndex((b) => foldSearch(b) === folded);
  if (branchIdx !== -1) return chart.palaces[branchIdx];

  throw new ChartError(`Không tìm thấy cung "${query}".`);
}

function formatStarSummary(star: Star, level: KnowledgeLevel) {
  const k = findStarKnowledge(star.name);
  return {
    name: star.name,
    element: star.element,
    status: star.status,
    statusLabel: star.status ? STATUS_LABEL[star.status] : null,
    category: k?.category ?? null,
    group: k?.group ?? null,
    nature: k?.nature ?? null,
    meaning: k ? k[level] : null,
    ruleId: k?.ruleId ?? null,
  };
}

function formatHoaLink(link: HoaLink) {
  return {
    hoa: link.hoa,
    star: link.star,
    palace: link.palace.name,
    branch: link.palace.branch,
    branchName: BRANCHES[link.palace.branch],
  };
}

// ==================== INSPECT PALACE ====================

export interface PalaceInspection {
  palace: {
    branch: number;
    branchName: string;
    id: string;
    stem: string;
    canChi: string;
    name: string;
    daiVanStart: number;
    tieuHan: string;
    trangSinh: string;
    isThan: boolean;
    isTuan: boolean;
    isTriet: boolean;
    isVoChinhDieu: boolean;
  };
  borrowedMainStars: {
    fromPalace: string;
    fromBranch: number;
    stars: ReturnType<typeof formatStarSummary>[];
  } | null;
  stars: {
    main: ReturnType<typeof formatStarSummary>[];
    good: ReturnType<typeof formatStarSummary>[];
    bad: ReturnType<typeof formatStarSummary>[];
    annual: ReturnType<typeof formatStarSummary>[];
  };
  relations: {
    tamHop: { palace: string; branch: number; branchName: string; mainStars: string[] }[];
    xungChieu: { palace: string; branch: number; branchName: string; mainStars: string[] };
    nhiHop: { palace: string; branch: number; branchName: string; mainStars: string[] };
    giapCung: { palace: string; branch: number; branchName: string; mainStars: string[] }[];
  };
  flyingTuHoa: ReturnType<typeof formatHoaLink>[];
  natalTuHoaHere: ReturnType<typeof formatHoaLink>[];
  patterns: DetectedPattern[];
  knowledge: {
    topic: string;
    meaning: string;
    source: string;
  } | null;
  trace: DomainTrace;
}

export function inspectPalace(
  chart: Chart,
  palaceQuery: string | number,
  level: KnowledgeLevel = 'beginner',
): PalaceInspection {
  const palace = resolvePalace(chart, palaceQuery);
  const rel = fullRelationsOf(palace.branch);
  const opp = chart.palaces[rel.xungChieu];
  const brief = (p: Palace) => ({
    palace: p.name,
    branch: p.branch,
    branchName: BRANCHES[p.branch],
    mainStars: p.mainStars.map((s) => s.name),
  });

  const isVoChinhDieu = palace.mainStars.length === 0;
  const borrowedMainStars = isVoChinhDieu
    ? {
        fromPalace: opp.name,
        fromBranch: opp.branch,
        stars: opp.mainStars.map((s) => formatStarSummary(s, level)),
      }
    : null;

  const flyingTuHoa = hoaLinks(chart, palace.stem).map(formatHoaLink);
  const natalTuHoaHere = natalHoa(chart)
    .filter((l) => l.palace.branch === palace.branch)
    .map(formatHoaLink);

  const patterns = detectPatterns(chart, { branch: palace.branch, level });
  const pk: PalaceKnowledge | null = findPalaceKnowledge(palace.name);

  const ruleIds = [
    'canchi.pillars_and_palace_stems',
    'menh_than_cuc.placement',
    'stars.chinh_tinh_14',
    'stars.phu_tinh_nam_phai',
    'stars.tu_hoa_nam_phai',
    ...(palace.isTuan || palace.isTriet ? ['stars.tuan_triet'] : []),
    ...(palace.annualStars.length > 0 ? ['cycles.dai_van_tieu_han_luu_nien'] : []),
    ...patterns.map((p) => p.ruleId),
  ];

  return {
    palace: {
      branch: palace.branch,
      branchName: BRANCHES[palace.branch],
      id: palace.id,
      stem: palace.stem,
      canChi: canChiOf(palace),
      name: palace.name,
      daiVanStart: palace.daiVanStart,
      tieuHan: palace.tieuHan,
      trangSinh: palace.trangSinh,
      isThan: palace.isThan,
      isTuan: palace.isTuan,
      isTriet: palace.isTriet,
      isVoChinhDieu,
    },
    borrowedMainStars,
    stars: {
      main: palace.mainStars.map((s) => formatStarSummary(s, level)),
      good: palace.goodStars.map((s) => formatStarSummary(s, level)),
      bad: palace.badStars.map((s) => formatStarSummary(s, level)),
      annual: palace.annualStars.map((s) => formatStarSummary(s, level)),
    },
    relations: {
      tamHop: rel.tamHop.map((b) => brief(chart.palaces[b])),
      xungChieu: brief(opp),
      nhiHop: brief(chart.palaces[rel.nhiHop]),
      giapCung: rel.giapCung.map((b) => brief(chart.palaces[b])),
    },
    flyingTuHoa,
    natalTuHoaHere,
    patterns,
    knowledge: pk
      ? {
          topic: pk.topic,
          meaning: pk[level],
          source: pk.source,
        }
      : null,
    trace: buildTrace(ruleIds),
  };
}

// ==================== INSPECT STAR IN CHART ====================

export interface StarOccurrence {
  kind: 'natal' | 'annual' | 'void' | 'trang_sinh' | 'special';
  starName: string;
  palace: string;
  branch: number;
  branchName: string;
  canChi: string;
  status: Star['status'];
  statusLabel: string | null;
  coLocatedStars: string[];
  relations: {
    tamHop: string[];
    xungChieu: string;
    nhiHop: string;
    giapCung: string[];
  };
}

export interface StarChartInspection {
  query: string;
  name: string;
  occurrences: StarOccurrence[];
  tuHoaLinks: {
    natal: ReturnType<typeof formatHoaLink>[];
    annual: ReturnType<typeof formatHoaLink>[];
    flyingFromPalaces: { fromPalace: string; stem: string; hoa: string }[];
  };
  knowledge: (Omit<StarKnowledge, 'beginner' | 'advanced'> & { meaning: string }) | null;
  trace: DomainTrace;
}

export function inspectStarInChart(
  chart: Chart,
  starQuery: string,
  level: KnowledgeLevel = 'beginner',
): StarChartInspection {
  const knowledge = findStarKnowledge(starQuery);
  const targetName = knowledge?.name ?? starQuery.trim();
  const matchesStar = (candidate: string) => {
    if (knowledge) {
      const ck = findStarKnowledge(candidate);
      return ck ? ck.slug === knowledge.slug : false;
    }
    return foldSearch(candidate) === foldSearch(starQuery);
  };

  const occurrences: StarOccurrence[] = [];
  for (const p of chart.palaces) {
    const rel = fullRelationsOf(p.branch);
    const relBrief = {
      tamHop: rel.tamHop.map((b) => chart.palaces[b].name),
      xungChieu: chart.palaces[rel.xungChieu].name,
      nhiHop: chart.palaces[rel.nhiHop].name,
      giapCung: rel.giapCung.map((b) => chart.palaces[b].name),
    };
    const coLocated = (exclude: string) =>
      natalStars(p)
        .map((s) => s.name)
        .filter((n) => n !== exclude);

    for (const s of natalStars(p)) {
      if (matchesStar(s.name)) {
        occurrences.push({
          kind: 'natal',
          starName: s.name,
          palace: p.name,
          branch: p.branch,
          branchName: BRANCHES[p.branch],
          canChi: canChiOf(p),
          status: s.status,
          statusLabel: s.status ? STATUS_LABEL[s.status] : null,
          coLocatedStars: coLocated(s.name),
          relations: relBrief,
        });
      }
    }
    for (const s of p.annualStars) {
      if (matchesStar(s.name)) {
        occurrences.push({
          kind: 'annual',
          starName: s.name,
          palace: p.name,
          branch: p.branch,
          branchName: BRANCHES[p.branch],
          canChi: canChiOf(p),
          status: s.status,
          statusLabel: s.status ? STATUS_LABEL[s.status] : null,
          coLocatedStars: coLocated(s.name),
          relations: relBrief,
        });
      }
    }
    if (p.isTuan && matchesStar('Tuần')) {
      occurrences.push({
        kind: 'void',
        starName: 'Tuần',
        palace: p.name,
        branch: p.branch,
        branchName: BRANCHES[p.branch],
        canChi: canChiOf(p),
        status: null,
        statusLabel: null,
        coLocatedStars: natalStars(p).map((s) => s.name),
        relations: relBrief,
      });
    }
    if (p.isTriet && matchesStar('Triệt')) {
      occurrences.push({
        kind: 'void',
        starName: 'Triệt',
        palace: p.name,
        branch: p.branch,
        branchName: BRANCHES[p.branch],
        canChi: canChiOf(p),
        status: null,
        statusLabel: null,
        coLocatedStars: natalStars(p).map((s) => s.name),
        relations: relBrief,
      });
    }
    if (matchesStar(p.trangSinh)) {
      occurrences.push({
        kind: 'trang_sinh',
        starName: p.trangSinh,
        palace: p.name,
        branch: p.branch,
        branchName: BRANCHES[p.branch],
        canChi: canChiOf(p),
        status: null,
        statusLabel: null,
        coLocatedStars: natalStars(p).map((s) => s.name),
        relations: relBrief,
      });
    }
    if (p.isThan && matchesStar('Thân')) {
      occurrences.push({
        kind: 'special',
        starName: 'Thân',
        palace: p.name,
        branch: p.branch,
        branchName: BRANCHES[p.branch],
        canChi: canChiOf(p),
        status: null,
        statusLabel: null,
        coLocatedStars: natalStars(p).map((s) => s.name),
        relations: relBrief,
      });
    }
    if (p.mainStars.length === 0 && matchesStar('Vô Chính Diệu')) {
      occurrences.push({
        kind: 'special',
        starName: 'Vô Chính Diệu',
        palace: p.name,
        branch: p.branch,
        branchName: BRANCHES[p.branch],
        canChi: canChiOf(p),
        status: null,
        statusLabel: null,
        coLocatedStars: natalStars(p).map((s) => s.name),
        relations: relBrief,
      });
    }
  }

  if (!knowledge && occurrences.length === 0) {
    throw new ChartError(`Không tìm thấy sao "${starQuery}".`);
  }

  const annualStem = chart.info.viewYearCanChi.split(' ')[0];
  const natalLinks = natalHoa(chart)
    .filter((l) => matchesStar(l.star) || matchesStar(l.hoa))
    .map(formatHoaLink);
  const annualLinks = hoaLinks(chart, annualStem)
    .filter((l) => matchesStar(l.star) || matchesStar(l.hoa))
    .map(formatHoaLink);

  const flyingFromPalaces = chart.palaces.flatMap((p) =>
    hoaLinks(chart, p.stem)
      .filter((l) => matchesStar(l.star))
      .map((l) => ({ fromPalace: p.name, stem: p.stem, hoa: l.hoa })),
  );

  const ruleIds = [
    ...(knowledge ? [knowledge.ruleId] : []),
    'stars.tu_hoa_nam_phai',
    ...(occurrences.some((o) => o.kind === 'annual') ? ['cycles.dai_van_tieu_han_luu_nien'] : []),
  ];

  const knowledgeOut = knowledge
    ? {
        name: knowledge.name,
        slug: knowledge.slug,
        aliases: knowledge.aliases,
        category: knowledge.category,
        element: knowledge.element,
        yinYang: knowledge.yinYang,
        group: knowledge.group,
        nature: knowledge.nature,
        ruleId: knowledge.ruleId,
        source: knowledge.source,
        meaning: knowledge[level],
      }
    : null;

  return {
    query: starQuery,
    name: targetName,
    occurrences,
    tuHoaLinks: {
      natal: natalLinks,
      annual: annualLinks,
      flyingFromPalaces,
    },
    knowledge: knowledgeOut,
    trace: buildTrace(ruleIds),
  };
}

// ==================== INSPECT TOPIC PALACES ====================

export interface TopicInspection {
  topic: Omit<TopicDefinition, 'methodology'> & { methodology: string };
  primaryPalaces: PalaceInspection[];
  secondaryPalaces: PalaceInspection[];
  patterns: DetectedPattern[];
  trace: DomainTrace;
}

export function inspectTopicPalaces(
  chart: Chart,
  topicId: string,
  level: KnowledgeLevel = 'beginner',
): TopicInspection {
  const topic = findTopic(topicId);
  if (!topic) {
    throw new ChartError(`Không tìm thấy chủ đề "${topicId}".`);
  }

  const primaryPalaces = topic.primaryPalaces.map((name) => inspectPalace(chart, name, level));
  const secondaryPalaces = topic.secondaryPalaces.map((name) => inspectPalace(chart, name, level));

  const seenPatterns = new Set<string>();
  const patterns: DetectedPattern[] = [];
  for (const ins of primaryPalaces) {
    for (const pat of ins.patterns) {
      const key = `${pat.id}|${pat.branch}`;
      if (!seenPatterns.has(key)) {
        seenPatterns.add(key);
        patterns.push(pat);
      }
    }
  }

  const ruleIds = [
    topic.ruleId,
    ...primaryPalaces.flatMap((i) => i.trace.ruleIds),
    ...secondaryPalaces.flatMap((i) => i.trace.ruleIds),
  ];

  return {
    topic: {
      id: topic.id,
      title: topic.title,
      primaryPalaces: topic.primaryPalaces,
      secondaryPalaces: topic.secondaryPalaces,
      keyStars: topic.keyStars,
      methodology: topic.methodology[level],
      ruleId: topic.ruleId,
      source: topic.source,
    },
    primaryPalaces,
    secondaryPalaces,
    patterns,
    trace: buildTrace(ruleIds),
  };
}

// ==================== DECADE (ĐẠI VẬN) ANALYSIS ====================

export interface DecadeAnalysis {
  order: number;
  fromAge: number;
  toAge: number;
  fromYear: number;
  toYear: number;
  state: DaiVan['state'];
  governingPalace: {
    name: string;
    branch: number;
    branchName: string;
    stem: string;
    canChi: string;
    mainStars: string[];
    isThan: boolean;
    isTuan: boolean;
    isTriet: boolean;
    trangSinh: string;
  };
  tamPhuongTuChinh: { palace: string; branch: number; branchName: string; mainStars: string[] }[];
  nhiHop: { palace: string; branch: number; branchName: string; mainStars: string[] };
  daiVanTuHoa: ReturnType<typeof formatHoaLink>[];
  voidNotes: string[];
  patterns: DetectedPattern[];
  trace: DomainTrace;
}

export function analyzeDecade(
  chart: Chart,
  ageOrOrder?: number,
  level: KnowledgeLevel = 'beginner',
): DecadeAnalysis {
  const timeline = daiVanTimeline(chart);
  let selected: DaiVan | undefined;
  let order = 1;

  if (ageOrOrder === undefined) {
    selected = currentDaiVan(chart) ?? timeline[0];
    order = timeline.indexOf(selected) + 1;
  } else {
    if (!Number.isInteger(ageOrOrder) || ageOrOrder < 1) {
      throw new ChartError('Tuổi hoặc thứ tự Đại Vận cần là số nguyên dương.');
    }
    if (ageOrOrder >= chart.info.cucNumber) {
      selected = timeline.find((v) => ageOrOrder >= v.fromAge && ageOrOrder <= v.toAge);
      if (!selected) {
        throw new ChartError(
          `Tuổi ${ageOrOrder} nằm ngoài 12 Đại Vận (${timeline[0].fromAge}–${timeline[timeline.length - 1].toAge}).`,
        );
      }
      order = timeline.indexOf(selected) + 1;
    } else if (ageOrOrder <= timeline.length) {
      selected = timeline[ageOrOrder - 1];
      order = ageOrOrder;
    } else {
      throw new ChartError(`Thứ tự Đại Vận phải nằm trong khoảng 1–${timeline.length}.`);
    }
  }

  const p = selected.palace;
  const rel = fullRelationsOf(p.branch);
  const tptc = tamPhuongTuChinh(chart, p.branch).map((pal) => ({
    palace: pal.name,
    branch: pal.branch,
    branchName: BRANCHES[pal.branch],
    mainStars: pal.mainStars.map((s) => s.name),
  }));
  const nhiHopPal = chart.palaces[rel.nhiHop];
  const daiVanTuHoa = hoaLinks(chart, p.stem).map(formatHoaLink);
  const patterns = detectPatterns(chart, { branch: p.branch, level });

  const voidNotes: string[] = [];
  if (p.isTuan) {
    voidNotes.push(`Cung Đại Vận ${p.name} có Tuần — nhịp chuyển biến diễn ra từ tốn, nên củng cố nền tảng.`);
  }
  if (p.isTriet) {
    voidNotes.push(`Cung Đại Vận ${p.name} có Triệt — chặng đầu dễ thay đổi hướng đi, cần rà soát kỹ kế hoạch.`);
  }
  if (p.mainStars.length === 0) {
    const opp = chart.palaces[rel.xungChieu];
    voidNotes.push(
      `Cung Đại Vận ${p.name} Vô Chính Diệu — mượn tham khảo chính tinh đối cung ${opp.name} (${opp.mainStars.map((s) => s.name).join(', ') || 'không có'}).`,
    );
  }

  const ruleIds = [
    'cycles.dai_van_tieu_han_luu_nien',
    'canchi.pillars_and_palace_stems',
    'stars.tu_hoa_nam_phai',
    ...(p.isTuan || p.isTriet ? ['stars.tuan_triet'] : []),
    ...patterns.map((pat) => pat.ruleId),
  ];

  return {
    order,
    fromAge: selected.fromAge,
    toAge: selected.toAge,
    fromYear: selected.fromYear,
    toYear: selected.toYear,
    state: selected.state,
    governingPalace: {
      name: p.name,
      branch: p.branch,
      branchName: BRANCHES[p.branch],
      stem: p.stem,
      canChi: canChiOf(p),
      mainStars: p.mainStars.map((s) => s.name),
      isThan: p.isThan,
      isTuan: p.isTuan,
      isTriet: p.isTriet,
      trangSinh: p.trangSinh,
    },
    tamPhuongTuChinh: tptc,
    nhiHop: {
      palace: nhiHopPal.name,
      branch: nhiHopPal.branch,
      branchName: BRANCHES[nhiHopPal.branch],
      mainStars: nhiHopPal.mainStars.map((s) => s.name),
    },
    daiVanTuHoa,
    voidNotes,
    patterns,
    trace: buildTrace(ruleIds),
  };
}

// ==================== ANNUAL & YEARLY RANGE ANALYSIS ====================

export type HanOverlapType =
  | 'đại_vận_trùng_tiểu_hạn'
  | 'tiểu_hạn_trùng_lưu_thái_tuế'
  | 'đại_vận_trùng_lưu_thái_tuế'
  | 'tiểu_hạn_trùng_mệnh'
  | 'tiểu_hạn_trùng_thân'
  | 'song_lộc'
  | 'song_kỵ'
  | 'lộc_kỵ_đồng_cung';

export interface HanOverlap {
  type: HanOverlapType;
  palace: string;
  branch: number;
  detail: string;
}

export interface AnnualAnalysis {
  viewYear: number;
  viewYearCanChi: string;
  age: number;
  activeDaiVan: {
    palace: string;
    branch: number;
    fromAge: number;
    toAge: number;
    stem: string;
  } | null;
  daiVanTuHoa: ReturnType<typeof formatHoaLink>[];
  tieuHan: {
    palace: string;
    branch: number;
    branchName: string;
    mainStars: string[];
  };
  luuThaiTue: {
    palace: string;
    branch: number;
    branchName: string;
    mainStars: string[];
  };
  luuNienTuHoa: ReturnType<typeof formatHoaLink>[];
  annualStarsByPalace: {
    palace: string;
    branch: number;
    branchName: string;
    stars: string[];
  }[];
  overlaps: HanOverlap[];
  trace: DomainTrace;
}

function detectOverlaps(
  chart: Chart,
  daiVan: DaiVan | null,
  tieuHan: Palace,
  luuThaiTue: Palace,
  dvHoa: HoaLink[],
  lnHoa: HoaLink[],
): HanOverlap[] {
  const overlaps: HanOverlap[] = [];
  const menh = chart.palaces.find((p) => p.name === 'Mệnh') ?? chart.palaces[0];
  const than = thanPalace(chart);

  if (daiVan && daiVan.palace.branch === tieuHan.branch) {
    overlaps.push({
      type: 'đại_vận_trùng_tiểu_hạn',
      palace: tieuHan.name,
      branch: tieuHan.branch,
      detail: `Đại Vận (${daiVan.fromAge}–${daiVan.toAge}) và Tiểu Hạn cùng đóng tại ${tieuHan.name}.`,
    });
  }
  if (tieuHan.branch === luuThaiTue.branch) {
    overlaps.push({
      type: 'tiểu_hạn_trùng_lưu_thái_tuế',
      palace: tieuHan.name,
      branch: tieuHan.branch,
      detail: `Tiểu Hạn trùng cung Lưu Thái Tuế tại ${tieuHan.name} (${BRANCHES[tieuHan.branch]}).`,
    });
  }
  if (daiVan && daiVan.palace.branch === luuThaiTue.branch) {
    overlaps.push({
      type: 'đại_vận_trùng_lưu_thái_tuế',
      palace: luuThaiTue.name,
      branch: luuThaiTue.branch,
      detail: `Đại Vận và Lưu Thái Tuế cùng đóng tại ${luuThaiTue.name}.`,
    });
  }
  if (tieuHan.branch === menh.branch) {
    overlaps.push({
      type: 'tiểu_hạn_trùng_mệnh',
      palace: menh.name,
      branch: menh.branch,
      detail: `Tiểu Hạn năm xem quay về cung Mệnh (${BRANCHES[menh.branch]}).`,
    });
  }
  if (tieuHan.branch === than.branch) {
    overlaps.push({
      type: 'tiểu_hạn_trùng_thân',
      palace: than.name,
      branch: than.branch,
      detail: `Tiểu Hạn năm xem đi qua cung có Thân (${than.name}).`,
    });
  }

  const natalLinks = natalHoa(chart);
  for (const p of chart.palaces) {
    const locSources: string[] = [];
    const kySources: string[] = [];

    if (p.goodStars.some((s) => s.name === 'Lộc Tồn')) locSources.push('Lộc Tồn bản mệnh');
    if (p.annualStars.some((s) => s.name === 'L.Lộc Tồn')) locSources.push('L.Lộc Tồn');
    for (const l of natalLinks) {
      if (l.palace.branch === p.branch && l.hoa === 'Hóa Lộc') locSources.push(`Hóa Lộc bản mệnh (${l.star})`);
      if (l.palace.branch === p.branch && l.hoa === 'Hóa Kỵ') kySources.push(`Hóa Kỵ bản mệnh (${l.star})`);
    }
    for (const l of dvHoa) {
      if (l.palace.branch === p.branch && l.hoa === 'Hóa Lộc') locSources.push(`Đại Vận Hóa Lộc (${l.star})`);
      if (l.palace.branch === p.branch && l.hoa === 'Hóa Kỵ') kySources.push(`Đại Vận Hóa Kỵ (${l.star})`);
    }
    for (const l of lnHoa) {
      if (l.palace.branch === p.branch && l.hoa === 'Hóa Lộc') locSources.push(`Lưu Niên Hóa Lộc (${l.star})`);
      if (l.palace.branch === p.branch && l.hoa === 'Hóa Kỵ') kySources.push(`Lưu Niên Hóa Kỵ (${l.star})`);
    }

    if (locSources.length >= 2) {
      overlaps.push({
        type: 'song_lộc',
        palace: p.name,
        branch: p.branch,
        detail: `${p.name} hội nhiều nguồn Lộc: ${locSources.join(', ')}.`,
      });
    }
    if (kySources.length >= 2) {
      overlaps.push({
        type: 'song_kỵ',
        palace: p.name,
        branch: p.branch,
        detail: `${p.name} hội nhiều nguồn Kỵ: ${kySources.join(', ')}.`,
      });
    }
    if (locSources.length >= 1 && kySources.length >= 1) {
      overlaps.push({
        type: 'lộc_kỵ_đồng_cung',
        palace: p.name,
        branch: p.branch,
        detail: `${p.name} đồng thời gặp ${locSources.join(', ')} và ${kySources.join(', ')}.`,
      });
    }
  }

  return overlaps;
}

export function analyzeAnnual(
  chart: Chart,
  viewYear?: number,
  level: KnowledgeLevel = 'beginner',
): AnnualAnalysis {
  const target = viewYear !== undefined ? withViewYear(chart, viewYear) : chart;
  const activeDv = currentDaiVan(target);
  const tieuHan = tieuHanPalace(target);
  const { stem: viewYearStemIdx, branch: viewYearBranch } = parseCanChi(target.info.viewYearCanChi);
  const luuThaiTue = target.palaces[viewYearBranch];
  const viewYearStem = target.info.viewYearCanChi.split(' ')[0];

  const dvHoa = activeDv ? hoaLinks(target, activeDv.palace.stem) : [];
  const lnHoa = hoaLinks(target, viewYearStem);
  const overlaps = detectOverlaps(target, activeDv, tieuHan, luuThaiTue, dvHoa, lnHoa);

  const annualStarsByPalace = target.palaces
    .filter((p) => p.annualStars.length > 0)
    .map((p) => ({
      palace: p.name,
      branch: p.branch,
      branchName: BRANCHES[p.branch],
      stars: p.annualStars.map((s) => s.name),
    }));

  // Khai thác `level` để tránh unused param và chọn rule trace thích hợp.
  const ruleIds = [
    'cycles.dai_van_tieu_han_luu_nien',
    'stars.tu_hoa_nam_phai',
    ...(viewYearStemIdx === 6 ? ['stars.khoi_viet_canh'] : []),
    ...(level === 'advanced' ? ['canchi.pillars_and_palace_stems'] : []),
  ];

  return {
    viewYear: target.info.viewYear,
    viewYearCanChi: target.info.viewYearCanChi,
    age: target.info.age,
    activeDaiVan: activeDv
      ? {
          palace: activeDv.palace.name,
          branch: activeDv.palace.branch,
          fromAge: activeDv.fromAge,
          toAge: activeDv.toAge,
          stem: activeDv.palace.stem,
        }
      : null,
    daiVanTuHoa: dvHoa.map(formatHoaLink),
    tieuHan: {
      palace: tieuHan.name,
      branch: tieuHan.branch,
      branchName: BRANCHES[tieuHan.branch],
      mainStars: tieuHan.mainStars.map((s) => s.name),
    },
    luuThaiTue: {
      palace: luuThaiTue.name,
      branch: luuThaiTue.branch,
      branchName: BRANCHES[luuThaiTue.branch],
      mainStars: luuThaiTue.mainStars.map((s) => s.name),
    },
    luuNienTuHoa: lnHoa.map(formatHoaLink),
    annualStarsByPalace,
    overlaps,
    trace: buildTrace(ruleIds),
  };
}

export interface YearlyRangeSummary {
  viewYear: number;
  viewYearCanChi: string;
  age: number;
  daiVanPalace: string | null;
  daiVanRange: string | null;
  tieuHanPalace: string;
  luuThaiTuePalace: string;
  luuNienTuHoa: ReturnType<typeof formatHoaLink>[];
  overlaps: HanOverlapType[];
}

export function analyzeYearlyRange(
  chart: Chart,
  fromYear: number,
  toYear: number,
): { fromYear: number; toYear: number; years: YearlyRangeSummary[]; trace: DomainTrace } {
  if (!Number.isInteger(fromYear) || !Number.isInteger(toYear)) {
    throw new ChartError('Khoảng năm xem phải là số nguyên.');
  }
  const count = toYear - fromYear + 1;
  if (count < 1) {
    throw new ChartError('Năm bắt đầu phải nhỏ hơn hoặc bằng năm kết thúc.');
  }
  if (count > 20) {
    throw new ChartError('Chỉ hỗ trợ xem tối đa 20 năm mỗi lần.');
  }

  const years: YearlyRangeSummary[] = [];
  const ruleIds = new Set<string>(['cycles.dai_van_tieu_han_luu_nien', 'stars.tu_hoa_nam_phai']);

  for (let year = fromYear; year <= toYear; year++) {
    const ann = analyzeAnnual(chart, year);
    for (const id of ann.trace.ruleIds) ruleIds.add(id);
    years.push({
      viewYear: ann.viewYear,
      viewYearCanChi: ann.viewYearCanChi,
      age: ann.age,
      daiVanPalace: ann.activeDaiVan?.palace ?? null,
      daiVanRange: ann.activeDaiVan ? `${ann.activeDaiVan.fromAge}–${ann.activeDaiVan.toAge}` : null,
      tieuHanPalace: ann.tieuHan.palace,
      luuThaiTuePalace: ann.luuThaiTue.palace,
      luuNienTuHoa: ann.luuNienTuHoa,
      overlaps: ann.overlaps.map((o) => o.type),
    });
  }

  return {
    fromYear,
    toYear,
    years,
    trace: buildTrace([...ruleIds]),
  };
}
