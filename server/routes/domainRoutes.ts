import { Router } from 'express';
import { ChartError, generateChartWithRules } from '../../src/core/chart';
import { MAX_YEAR, MIN_YEAR } from '../../src/core/constants';
import { analyzeAnnual, analyzeDecade, analyzeYearlyRange, inspectPalace } from '../../src/core/domain';
import {
  detectPatterns,
  listKnowledgeCatalog,
  searchKnowledge,
  type KnowledgeCategory,
  type KnowledgeLevel,
} from '../../src/core/knowledge';
import { toIso, toSolar } from '../../src/core/lunar';
import { RULESET_VERSION, TUVI_RULESET, getRulesetSummary, type ChartRuleOptions } from '../../src/core/rules';
import type { BirthInput, Chart } from '../../src/core/types';
import { RateLimiter } from '../rateLimit';

const HOUR = 3_600_000;
const LATE_ZI_VALUES = new Set(['same_day', 'next_day']);
const LEAP_MONTH_VALUES = new Set(['keep_month', 'split_15']);
const KHOI_VIET_VALUES = new Set(['ngo_dan_natal_suu_mui_annual', 'ngo_dan', 'suu_mui']);
const CALENDAR_SOURCE_VALUES = new Set(['vn_almanac', 'astronomical_utc7']);
const MENH_CHU_VALUES = new Set(['year_branch_xuong', 'year_branch_khuc', 'menh_branch_khuc']);
const THAN_CHU_VALUES = new Set(['ty_hoa', 'ty_linh']);
const KNOWLEDGE_CATEGORIES = new Set(['all', 'star', 'palace', 'pattern', 'topic']);
const KNOWLEDGE_LEVELS = new Set(['beginner', 'advanced']);

const plainObject = (value: unknown): Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

const text = (value: unknown, maxLen = 40) => (typeof value === 'string' ? value.slice(0, maxLen) : '');

function parseLevel(value: unknown): KnowledgeLevel {
  if (value === undefined || value === null || value === '') return 'beginner';
  if (typeof value === 'string' && KNOWLEDGE_LEVELS.has(value)) return value as KnowledgeLevel;
  throw new ChartError('Tham số level không hợp lệ (chấp nhận: beginner, advanced).');
}

function ruleOptionsFrom(body: Record<string, unknown>): ChartRuleOptions {
  const options: ChartRuleOptions = {};
  if (body.lateZi !== undefined && body.lateZi !== null && body.lateZi !== '') {
    if (typeof body.lateZi === 'string' && LATE_ZI_VALUES.has(body.lateZi)) {
      options.lateZi = body.lateZi as ChartRuleOptions['lateZi'];
    } else {
      throw new ChartError('Tùy chọn lateZi không hợp lệ (chấp nhận: same_day, next_day).');
    }
  }
  if (body.leapMonthPolicy !== undefined && body.leapMonthPolicy !== null && body.leapMonthPolicy !== '') {
    if (typeof body.leapMonthPolicy === 'string' && LEAP_MONTH_VALUES.has(body.leapMonthPolicy)) {
      options.leapMonthPolicy = body.leapMonthPolicy as ChartRuleOptions['leapMonthPolicy'];
    } else {
      throw new ChartError('Tùy chọn leapMonthPolicy không hợp lệ (chấp nhận: keep_month, split_15).');
    }
  }
  if (body.khoiVietCanh !== undefined && body.khoiVietCanh !== null && body.khoiVietCanh !== '') {
    if (typeof body.khoiVietCanh === 'string' && KHOI_VIET_VALUES.has(body.khoiVietCanh)) {
      options.khoiVietCanh = body.khoiVietCanh as ChartRuleOptions['khoiVietCanh'];
    } else {
      throw new ChartError('Tùy chọn khoiVietCanh không hợp lệ (chấp nhận: ngo_dan_natal_suu_mui_annual, ngo_dan, suu_mui).');
    }
  }
  if (body.birthHour24 !== undefined && body.birthHour24 !== null && body.birthHour24 !== '') {
    const hour =
      typeof body.birthHour24 === 'number'
        ? body.birthHour24
        : typeof body.birthHour24 === 'string' && /^\d+$/.test(body.birthHour24.trim())
          ? Number(body.birthHour24.trim())
          : NaN;
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
      throw new ChartError('birthHour24 phải là số nguyên từ 0 đến 23.');
    }
    options.birthHour24 = hour;
  }
  if (body.calendarSource !== undefined && body.calendarSource !== null && body.calendarSource !== '') {
    if (typeof body.calendarSource === 'string' && CALENDAR_SOURCE_VALUES.has(body.calendarSource)) {
      options.calendarSource = body.calendarSource as ChartRuleOptions['calendarSource'];
    } else {
      throw new ChartError('Tùy chọn calendarSource không hợp lệ (chấp nhận: vn_almanac, astronomical_utc7).');
    }
  }
  if (body.menhChuMode !== undefined && body.menhChuMode !== null && body.menhChuMode !== '') {
    if (typeof body.menhChuMode === 'string' && MENH_CHU_VALUES.has(body.menhChuMode)) {
      options.menhChuMode = body.menhChuMode as ChartRuleOptions['menhChuMode'];
    } else {
      throw new ChartError('Tùy chọn menhChuMode không hợp lệ (chấp nhận: year_branch_xuong, year_branch_khuc, menh_branch_khuc).');
    }
  }
  if (body.thanChuMode !== undefined && body.thanChuMode !== null && body.thanChuMode !== '') {
    if (typeof body.thanChuMode === 'string' && THAN_CHU_VALUES.has(body.thanChuMode)) {
      options.thanChuMode = body.thanChuMode as ChartRuleOptions['thanChuMode'];
    } else {
      throw new ChartError('Tùy chọn thanChuMode không hợp lệ (chấp nhận: ty_hoa, ty_linh).');
    }
  }
  return options;
}

function parseLunarDate(dob: string): { year: number; month: number; day: number } {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(dob);
  const vn = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dob);
  const parts = iso ? [iso[1], iso[2], iso[3]] : vn ? [vn[3], vn[2], vn[1]] : null;
  if (!parts) throw new ChartError('Ngày sinh âm lịch chưa hợp lệ.');
  const [year, month, day] = parts.map(Number);
  if (year < MIN_YEAR || year > MAX_YEAR) {
    throw new ChartError(`Năm sinh cần nằm trong khoảng ${MIN_YEAR} – ${MAX_YEAR}.`);
  }
  if (!Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1 || day > 30) {
    throw new ChartError('Ngày sinh âm lịch chưa hợp lệ.');
  }
  return { year, month, day };
}

function birthFrom(body: Record<string, unknown>): BirthInput {
  const birth = plainObject(body.birth);
  const rawDob = text(birth.dob).trim();
  const calendar = birth.calendar === undefined || birth.calendar === null || birth.calendar === '' ? 'solar' : birth.calendar;
  if (calendar !== 'solar' && calendar !== 'lunar') {
    throw new ChartError('Loại lịch không hợp lệ (chấp nhận: solar, lunar).');
  }

  let dob = rawDob;
  if (calendar === 'lunar') {
    if (birth.leapMonth !== undefined && typeof birth.leapMonth !== 'boolean') {
      throw new ChartError('leapMonth phải là giá trị boolean (true/false).');
    }
    const solar = toSolar(parseLunarDate(rawDob), birth.leapMonth === true);
    if (!solar) {
      throw new ChartError('Ngày âm lịch không tồn tại (kiểm tra ngày, tháng hoặc tháng nhuận).');
    }
    dob = toIso(solar);
  }

  const rawViewYear = body.viewYear !== undefined ? body.viewYear : birth.viewYear;
  const viewYear = rawViewYear === undefined ? new Date().getFullYear() : Number(rawViewYear);

  return {
    name: '',
    dob,
    hour: text(birth.hour) as BirthInput['hour'],
    gender: text(birth.gender) as BirthInput['gender'],
    viewYear,
  };
}

const chartFrom = (body: Record<string, unknown>): Chart =>
  generateChartWithRules(birthFrom(body), ruleOptionsFrom(body));

export function createDomainRouter({ limitPerHour = 600 } = {}) {
  const router = Router();
  const limiter = new RateLimiter(HOUR);

  router.use((req, res, next) => {
    if (limiter.take(String(req.ip), limitPerHour)) {
      res.status(429).json({ error: 'Bạn đã gửi quá nhiều yêu cầu tra cứu trong giờ này. Vui lòng thử lại sau.' });
      return;
    }
    next();
  });

  router.post('/chart', (req, res) => {
    const body = plainObject(req.body);
    const level = parseLevel(body.level);
    const chart = chartFrom(body);
    const patterns = detectPatterns(chart, { level });
    res.set('Cache-Control', 'no-store').json({
      rulesetVersion: RULESET_VERSION,
      chart,
      patterns,
    });
  });

  router.post('/palace', (req, res) => {
    const body = plainObject(req.body);
    const level = parseLevel(body.level);
    const palace = body.palace;
    if (typeof palace !== 'string' && typeof palace !== 'number') {
      throw new ChartError('Vui lòng chọn cung cần xem.');
    }
    const chart = chartFrom(body);
    res.set('Cache-Control', 'no-store').json(inspectPalace(chart, palace, level));
  });

  router.post('/horoscope', (req, res) => {
    const body = plainObject(req.body);
    const level = parseLevel(body.level);
    const chart = chartFrom(body);
    const viewYear = chart.info.viewYear;
    const ageOrOrder =
      body.ageOrOrder === undefined || body.ageOrOrder === null ? undefined : Number(body.ageOrOrder);
    // Không truyền lại viewYear cho analyzeAnnual để giữ nguyên annualStars khi khoiVietCanh = 'ngo_dan'.
    const annual = analyzeAnnual(chart, undefined, level);
    const decade = analyzeDecade(chart, ageOrOrder, level);
    const yearlyRange =
      body.toYear !== undefined ? analyzeYearlyRange(chart, viewYear, Number(body.toYear)) : undefined;
    res.set('Cache-Control', 'no-store').json({
      rulesetVersion: RULESET_VERSION,
      annual,
      decade,
      ...(yearlyRange ? { yearlyRange } : {}),
    });
  });

  router.get('/knowledge', (req, res) => {
    const categoryRaw = req.query.category;
    const queryRaw = req.query.q;
    const levelRaw = req.query.level;
    if (categoryRaw !== undefined && typeof categoryRaw !== 'string') {
      throw new ChartError('Tham số category không hợp lệ.');
    }
    if (queryRaw !== undefined && typeof queryRaw !== 'string') {
      throw new ChartError('Tham số q không hợp lệ.');
    }
    if (levelRaw !== undefined && typeof levelRaw !== 'string') {
      throw new ChartError('Tham số level không hợp lệ.');
    }
    const level = parseLevel(levelRaw);
    const hasCategory = typeof categoryRaw === 'string' && categoryRaw.trim().length > 0;
    const hasQuery = typeof queryRaw === 'string' && queryRaw.trim().length > 0;
    res.set('Cache-Control', 'public, max-age=3600');
    if (!hasCategory && !hasQuery) {
      res.json(listKnowledgeCatalog());
      return;
    }
    const category = hasCategory ? categoryRaw.trim() : 'all';
    if (!KNOWLEDGE_CATEGORIES.has(category)) {
      throw new ChartError('Tham số category không hợp lệ (chấp nhận: all, star, palace, pattern, topic).');
    }
    res.json(
      searchKnowledge({
        category: category as KnowledgeCategory,
        query: hasQuery ? queryRaw.trim().slice(0, 120) : '',
        level,
      }),
    );
  });

  router.get('/rules', (_req, res) => {
    res.set('Cache-Control', 'public, max-age=3600').json({
      version: RULESET_VERSION,
      summary: getRulesetSummary(),
      rules: TUVI_RULESET,
    });
  });

  return router;
}
