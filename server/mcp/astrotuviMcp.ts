import { createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as NodeStream } from 'node:stream/web';
import { fileURLToPath } from 'node:url';
import { McpServer, createMcpHandler } from '@modelcontextprotocol/server';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { chartContext } from '../../src/core/aiContext';
import { canChiOf, daiVanTimeline } from '../../src/core/analysis';
import { BRANCHES } from '../../src/core/canChi';
import { ChartError, generateChartWithRules } from '../../src/core/chart';
import {
  analyzeAnnual,
  analyzeDecade,
  analyzeYearlyRange,
  inspectPalace,
  inspectTopicPalaces,
} from '../../src/core/domain';
import { verifyReadingGrounding } from '../../src/core/grounding';
import {
  PALACE_KNOWLEDGE,
  PATTERN_CATALOG,
  STAR_KNOWLEDGE,
  detectPatterns,
  findPalaceKnowledge,
  findStarKnowledge,
  findTopic,
  listKnowledgeCatalog,
  searchKnowledge,
} from '../../src/core/knowledge';
import { resolveReading, type ReadingKind } from '../../src/core/readings';
import { RULESET_VERSION, TUVI_RULESET, getRulesetSummary } from '../../src/core/rules';
import type { BirthInput, Chart, Gender, HourKey } from '../../src/core/types';
import { anonymize } from '../anonymize';
import { chatPrompt, readingPrompt } from '../prompts';

const SERVER_NAME = 'AstroTuVi';
const SERVER_VERSION = '2.1.0';

const HOUR_KEYS = [
  'ty',
  'suu',
  'dan',
  'mao',
  'thin',
  'ty_snake',
  'ngo',
  'mui',
  'than',
  'dau',
  'tuat',
  'hoi',
] as const satisfies readonly HourKey[];

const GENDERS = ['Nam giới', 'Nữ giới'] as const satisfies readonly Gender[];
const LEVELS = ['beginner', 'advanced'] as const;
const LATE_ZI_POLICIES = ['same_day', 'next_day'] as const;
const LEAP_MONTH_POLICIES = ['keep_month', 'split_15'] as const;
const KHOI_VIET_CANH_POLICIES = ['ngo_dan_natal_suu_mui_annual', 'ngo_dan', 'suu_mui'] as const;
const CALENDAR_SOURCES = ['vn_almanac', 'astronomical_utc7'] as const;
const MENH_CHU_MODES = ['year_branch_xuong', 'year_branch_khuc', 'menh_branch_khuc'] as const;
const THAN_CHU_MODES = ['ty_hoa', 'ty_linh'] as const;
const READING_KINDS = ['holistic', 'self', 'palace', 'deep'] as const satisfies readonly ReadingKind[];

const SKILL_FALLBACK = `---
name: astrotuvi-interpretation
description: Hướng dẫn luận giải lá số Tử Vi Nam phái Việt Nam (Vân Đằng Thái Thứ Lang, UTC+7) bằng MCP AstroTuVi.
---

# Kỹ năng Luận giải Tử Vi AstroTuVi (Nam phái Việt Nam)

## 1. Nguyên tắc cốt lõi
- AI chỉ diễn giải dữ kiện xác định từ MCP tool; không tự tính lại, không thêm/bớt sao, cung, độ sáng hay vận hạn.
- Tách bạch rõ *Dữ kiện lá số* (trích từ tool) và *Nhận định luận giải* (xu hướng tham khảo).
- Không lặp lại họ tên hoặc thông tin định danh cá nhân của người dùng.

## 2. Thu thập & xác nhận thông tin sinh
- \`dob\`: ngày sinh dương lịch Việt Nam (UTC+7), định dạng YYYY-MM-DD (hoặc DD/MM/YYYY). Nếu là âm lịch, yêu cầu xác nhận ngày dương lịch tương ứng.
- \`hour\`: mã giờ sinh (\`ty\`, \`suu\`, \`dan\`, \`mao\`, \`thin\`, \`ty_snake\`, \`ngo\`, \`mui\`, \`than\`, \`dau\`, \`tuat\`, \`hoi\`).
- \`gender\`: "Nam giới" hoặc "Nữ giới"; \`viewYear\`: năm xem (mặc định năm hiện tại).
- Tháng nhuận: xác nhận \`keep_month\` (mặc định) hoặc \`split_15\`.
- Giờ Tý muộn 23:00–23:59: xác nhận \`same_day\` (mặc định) hoặc \`next_day\` kèm \`birthHour24: 23\`.

## 3. Thứ tự gọi MCP tools chuẩn
1. \`tuvi_get_natal_chart\`
2. \`tuvi_get_topic_palaces\` / \`tuvi_get_palace_detail\` / \`tuvi_get_horoscope\` / \`tuvi_get_decadal_overview\` / \`tuvi_get_yearly_overview\`
3. \`tuvi_lookup_knowledge\`
4. Soạn nháp kèm căn cứ \`[[Tên sao|Tên cung]]\`
5. **Bắt buộc** gọi \`tuvi_verify_citations\` để tự kiểm và sửa hết lỗi trước khi trả lời người dùng.

## 4. Quy tắc dẫn nguồn & căn cứ
- Dùng đúng định dạng \`[[Tên sao|Tên cung]]\`, trong đó tên cung là cung sao thực sự đóng.
- Không chấm điểm vận mệnh, không đưa tỷ lệ phần trăm, không phán chắc chắn, không bói toán/cúng giải hạn, không dự báo cái chết hay bệnh cụ thể.
- Với sức khỏe, pháp lý, tài chính: nêu điều cần lưu tâm và khuyên hỏi chuyên gia.

## 5. Cấp độ người đọc
- \`beginner\`: câu ngắn, giải thích thuật ngữ lần đầu, tập trung gợi ý thực hành.
- \`advanced\`: phân tích đầy đủ tam phương tứ chính, nhị hợp, giáp cung, Tứ Hóa phi tinh, chồng hạn, \`ruleId\` và dị bản trường phái.
`;

function loadSkillMarkdown(): string {
  const candidates: string[] = [
    path.resolve(process.cwd(), 'docs/skills/astrotuvi-interpretation/SKILL.md'),
  ];
  try {
    if (typeof import.meta?.url === 'string') {
      candidates.push(
        fileURLToPath(new URL('../../docs/skills/astrotuvi-interpretation/SKILL.md', import.meta.url)),
      );
    }
  } catch {
    // Bỏ qua trong môi trường đóng gói CJS (ví dụ Vercel serverless).
  }
  for (const file of candidates) {
    try {
      return readFileSync(file, 'utf8');
    } catch {
      // Thử đường dẫn kế tiếp hoặc dùng bản dự phòng tích hợp sẵn.
    }
  }
  return SKILL_FALLBACK;
}

const currentYear = () => new Date().getFullYear();

const birthFields = {
  dob: z.string().describe('Ngày sinh dương lịch Việt Nam (UTC+7), định dạng YYYY-MM-DD (hỗ trợ DD/MM/YYYY)'),
  hour: z
    .enum(HOUR_KEYS)
    .describe(
      'Mã giờ sinh: ty (23:00–00:59), suu (01:00–02:59), dan (03:00–04:59), mao (05:00–06:59), thin (07:00–08:59), ty_snake (09:00–10:59), ngo (11:00–12:59), mui (13:00–14:59), than (15:00–16:59), dau (17:00–18:59), tuat (19:00–20:59), hoi (21:00–22:59)',
    ),
  gender: z.enum(GENDERS).describe('Giới tính: "Nam giới" hoặc "Nữ giới"'),
  viewYear: z
    .number()
    .int()
    .min(1899)
    .max(2220)
    .optional()
    .describe('Năm xem vận hạn dương lịch (mặc định là năm hiện tại)'),
  lateZi: z
    .enum(LATE_ZI_POLICIES)
    .optional()
    .describe('Quy ước giờ Tý muộn 23:00–23:59: same_day (mặc định) hoặc next_day'),
  birthHour24: z
    .number()
    .int()
    .min(0)
    .max(23)
    .optional()
    .describe('Giờ sinh 24h (đặt 23 cùng lateZi=next_day để sang ngày kế tiếp)'),
  leapMonthPolicy: z
    .enum(LEAP_MONTH_POLICIES)
    .optional()
    .describe('Quy ước tháng nhuận âm lịch: keep_month (mặc định) hoặc split_15'),
  khoiVietCanh: z
    .enum(KHOI_VIET_CANH_POLICIES)
    .optional()
    .describe('Quy ước Thiên Khôi/Việt can Canh: ngo_dan_natal_suu_mui_annual (mặc định), ngo_dan, hoặc suu_mui'),
  calendarSource: z
    .enum(CALENDAR_SOURCES)
    .optional()
    .describe('Nguồn âm lịch: vn_almanac (mặc định, @dqcai/vn-lunar lịch sử) hoặc astronomical_utc7 (thuần Meeus Ch. 49 UTC+7)'),
  menhChuMode: z
    .enum(MENH_CHU_MODES)
    .optional()
    .describe('Quy ước Chủ Mệnh: year_branch_xuong (mặc định), year_branch_khuc, hoặc menh_branch_khuc'),
  thanChuMode: z
    .enum(THAN_CHU_MODES)
    .optional()
    .describe('Quy ước Chủ Thân: ty_hoa (mặc định) hoặc ty_linh'),
  level: z
    .enum(LEVELS)
    .optional()
    .describe('Cấp độ giải thích: beginner (phổ thông, mặc định) hoặc advanced (chuyên sâu)'),
};

type BirthParams = {
  dob: string;
  hour: HourKey;
  gender: Gender;
  viewYear?: number;
  lateZi?: (typeof LATE_ZI_POLICIES)[number];
  birthHour24?: number;
  leapMonthPolicy?: (typeof LEAP_MONTH_POLICIES)[number];
  khoiVietCanh?: (typeof KHOI_VIET_CANH_POLICIES)[number];
  calendarSource?: (typeof CALENDAR_SOURCES)[number];
  menhChuMode?: (typeof MENH_CHU_MODES)[number];
  thanChuMode?: (typeof THAN_CHU_MODES)[number];
  level?: (typeof LEVELS)[number];
};

function chartFromBirth(params: BirthParams): Chart {
  const input: BirthInput = {
    name: '',
    dob: params.dob,
    hour: params.hour,
    gender: params.gender,
    viewYear: params.viewYear ?? currentYear(),
  };
  return generateChartWithRules(input, {
    lateZi: params.lateZi,
    birthHour24: params.birthHour24,
    leapMonthPolicy: params.leapMonthPolicy,
    khoiVietCanh: params.khoiVietCanh,
    calendarSource: params.calendarSource,
    menhChuMode: params.menhChuMode,
    thanChuMode: params.thanChuMode,
  });
}

function nonPiiInfo(chart: Chart) {
  const { info } = chart;
  return {
    gender: info.gender,
    hour: info.hour,
    lunar: info.lunar,
    yearCanChi: info.yearCanChi,
    monthCanChi: info.monthCanChi,
    dayCanChi: info.dayCanChi,
    hourCanChi: info.hourCanChi,
    viewYear: info.viewYear,
    viewYearCanChi: info.viewYearCanChi,
    age: info.age,
    amDuong: info.amDuong,
    amDuongLy: info.amDuongLy,
    menh: info.menh,
    menhElement: info.menhElement,
    cuc: info.cuc,
    cucNumber: info.cucNumber,
    cucElement: info.cucElement,
    cucMenhRelation: info.cucMenhRelation,
    menhChu: info.menhChu,
    thanChu: info.thanChu,
  };
}

const READ_ONLY_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
} as const;

const jsonResult = (data: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  isError: false,
});

const errorResult = (message: string) => ({
  content: [{ type: 'text' as const, text: message }],
  isError: true,
});

function runTool(work: () => unknown) {
  try {
    return jsonResult(work());
  } catch (err) {
    if (err instanceof ChartError) return errorResult(err.message);
    throw err;
  }
}

function parsePromptViewYear(raw?: string): number {
  if (raw === undefined || raw.trim() === '') return currentYear();
  if (!/^\d{4}$/.test(raw.trim())) {
    throw new ChartError('Tham số viewYear phải là năm dương lịch gồm 4 chữ số.');
  }
  return Number(raw.trim());
}

/**
 * Xây dựng máy chủ MCP xác định của AstroTuVi (8 tools, 6 resources, 2 prompts).
 * Không chứa tên/PII trong dữ kiện lá số trả về.
 */
export function buildAstroTuViMcpServer(): McpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });

  // ==================== 8 DETERMINISTIC TOOLS ====================

  server.registerTool(
    'tuvi_get_natal_chart',
    {
      title: 'Lấy lá số Tử Vi gốc',
      description:
        'An lá số Tử Vi Nam phái Việt Nam (UTC+7) xác định từ ngày giờ sinh và giới tính. Trả về chartContext không chứa PII, phiên bản ruleset và các cách cục được nhận diện.',
      inputSchema: z.object({
        ...birthFields,
        includeKnowledge: z
          .boolean()
          .optional()
          .describe('Khi true, kèm diễn giải đầy đủ cách cục và kiến thức nền tảng cho từng cung.'),
      }),
      annotations: READ_ONLY_ANNOTATIONS,
    },
    (params) =>
      runTool(() => {
        const chart = chartFromBirth(params);
        const level = params.level ?? 'beginner';
        const patterns = detectPatterns(chart, { level });
        const detectedPatterns = params.includeKnowledge
          ? patterns
          : patterns.map((p) => ({
              id: p.id,
              name: p.name,
              category: p.category,
              palace: p.palace,
              branch: p.branch,
              evidence: p.evidence,
            }));

        return {
          rulesetVersion: RULESET_VERSION,
          level,
          ruleOptions: {
            lateZi: params.lateZi ?? 'same_day',
            leapMonthPolicy: params.leapMonthPolicy ?? 'keep_month',
            khoiVietCanh: params.khoiVietCanh ?? 'ngo_dan_natal_suu_mui_annual',
          },
          info: nonPiiInfo(chart),
          context: chartContext(chart),
          detectedPatterns,
          ...(params.includeKnowledge
            ? {
                palaceKnowledge: chart.palaces.map((p) => {
                  const pk = findPalaceKnowledge(p.name);
                  return {
                    palace: p.name,
                    branch: p.branch,
                    topic: pk?.topic ?? null,
                    meaning: pk ? pk[level] : null,
                    source: pk?.source ?? null,
                  };
                }),
              }
            : {}),
        };
      }),
  );

  server.registerTool(
    'tuvi_get_palace_detail',
    {
      title: 'Xem chi tiết một cung',
      description:
        'Phân tích chi tiết một cung trên lá số: chính/phụ/lưu tinh, độ sáng, sao mượn (nếu Vô Chính Diệu), tam hợp, xung chiếu, nhị hợp, giáp cung, Tứ Hóa phi tinh, cách cục và kiến thức cung.',
      inputSchema: z.object({
        ...birthFields,
        palace: z
          .union([z.string(), z.number().int().min(0).max(11)])
          .describe('Tên cung (ví dụ "Mệnh", "Quan Lộc"), mã cung ("dan"), tên chi ("Dần") hoặc chỉ số địa chi 0–11.'),
      }),
      annotations: READ_ONLY_ANNOTATIONS,
    },
    (params) =>
      runTool(() => {
        const chart = chartFromBirth(params);
        return inspectPalace(chart, params.palace, params.level ?? 'beginner');
      }),
  );

  server.registerTool(
    'tuvi_get_horoscope',
    {
      title: 'Xem vận hạn năm xem',
      description:
        'Phân tích lưu niên cho năm xem: Đại Vận hiện hành, Tứ Hóa Đại Vận, Tiểu Hạn, Lưu Thái Tuế, Lưu Niên Tứ Hóa, 11 sao lưu và các thế chồng hạn.',
      inputSchema: z.object({ ...birthFields }),
      annotations: READ_ONLY_ANNOTATIONS,
    },
    (params) =>
      runTool(() => {
        const chart = chartFromBirth(params);
        return analyzeAnnual(chart, undefined, params.level ?? 'beginner');
      }),
  );

  server.registerTool(
    'tuvi_get_decadal_overview',
    {
      title: 'Xem tổng quan Đại Vận',
      description:
        'Phân tích một Đại Vận cụ thể (theo tuổi âm hoặc thứ tự 1–12; mặc định Đại Vận hiện tại) kèm toàn bộ lịch trình 12 Đại Vận của lá số.',
      inputSchema: z.object({
        ...birthFields,
        ageOrOrder: z
          .number()
          .int()
          .min(1)
          .optional()
          .describe('Tuổi âm hoặc thứ tự Đại Vận (1–12). Bỏ trống để xem Đại Vận hiện tại theo năm xem.'),
      }),
      annotations: READ_ONLY_ANNOTATIONS,
    },
    (params) =>
      runTool(() => {
        const chart = chartFromBirth(params);
        const level = params.level ?? 'beginner';
        const selectedDecade = analyzeDecade(chart, params.ageOrOrder, level);
        const timeline = daiVanTimeline(chart).map((v, idx) => ({
          order: idx + 1,
          palace: v.palace.name,
          branch: v.palace.branch,
          branchName: BRANCHES[v.palace.branch],
          stem: v.palace.stem,
          canChi: canChiOf(v.palace),
          fromAge: v.fromAge,
          toAge: v.toAge,
          fromYear: v.fromYear,
          toYear: v.toYear,
          state: v.state,
          mainStars: v.palace.mainStars.map((s) => s.name),
          isTuan: v.palace.isTuan,
          isTriet: v.palace.isTriet,
        }));
        return {
          rulesetVersion: RULESET_VERSION,
          selectedDecade,
          timeline,
        };
      }),
  );

  server.registerTool(
    'tuvi_get_yearly_overview',
    {
      title: 'Quét vận hạn nhiều năm (1–20 năm)',
      description:
        'Tóm tắt Đại Vận, Tiểu Hạn, Lưu Thái Tuế, Lưu Niên Tứ Hóa và các thế chồng hạn qua một khoảng 1–20 năm liên tiếp.',
      inputSchema: z.object({
        ...birthFields,
        fromYear: z.number().int().describe('Năm bắt đầu (dương lịch)'),
        toYear: z.number().int().describe('Năm kết thúc (dương lịch, tối đa 20 năm tính cả hai đầu)'),
      }),
      annotations: READ_ONLY_ANNOTATIONS,
    },
    (params) =>
      runTool(() => {
        const chart = chartFromBirth(params);
        return analyzeYearlyRange(chart, params.fromYear, params.toYear);
      }),
  );

  server.registerTool(
    'tuvi_get_topic_palaces',
    {
      title: 'Xem nhóm cung theo chủ đề',
      description:
        'Đọc các cung chính, cung phụ, phương pháp luận và cách cục liên quan tới một chủ đề trong kho tri thức (ví dụ: ban-menh, su-nghiep, tai-bach, tinh-duyen, suc-khoe, gia-dao...).',
      inputSchema: z.object({
        ...birthFields,
        topicId: z.string().describe('Mã chủ đề trong tuvi://knowledge/catalog hoặc tuvi_lookup_knowledge'),
      }),
      annotations: READ_ONLY_ANNOTATIONS,
    },
    (params) =>
      runTool(() => {
        const chart = chartFromBirth(params);
        return inspectTopicPalaces(chart, params.topicId, params.level ?? 'beginner');
      }),
  );

  server.registerTool(
    'tuvi_lookup_knowledge',
    {
      title: 'Tra cứu kho tri thức Tử Vi',
      description:
        'Tìm kiếm và tra cứu chính xác sao, cung, cách cục và chủ đề trong kho tri thức Nam phái AstroTuVi.',
      inputSchema: z.object({
        category: z
          .enum(['all', 'star', 'palace', 'pattern', 'topic'])
          .optional()
          .describe('Phạm vi tra cứu (mặc định: all)'),
        query: z.string().optional().describe('Từ khóa hoặc tên sao/cung/cách cục/chủ đề'),
        level: z.enum(LEVELS).optional().describe('Cấp độ giải thích: beginner (mặc định) hoặc advanced'),
      }),
      annotations: READ_ONLY_ANNOTATIONS,
    },
    ({ category = 'all', query, level = 'beginner' }) =>
      runTool(() => {
        const catalog = listKnowledgeCatalog();
        const trimmed = query?.trim() ?? '';
        const starMatch =
          trimmed && (category === 'all' || category === 'star') ? findStarKnowledge(trimmed) : null;
        const palaceMatch =
          trimmed && (category === 'all' || category === 'palace') ? findPalaceKnowledge(trimmed) : null;
        const topicMatch =
          trimmed && (category === 'all' || category === 'topic') ? findTopic(trimmed) : null;
        const results = searchKnowledge({ category, query: trimmed, level });

        return {
          rulesetVersion: RULESET_VERSION,
          category,
          level,
          counts: catalog.counts,
          exactMatch:
            starMatch || palaceMatch || topicMatch
              ? {
                  ...(starMatch ? { star: starMatch } : {}),
                  ...(palaceMatch ? { palace: palaceMatch } : {}),
                  ...(topicMatch ? { topic: topicMatch } : {}),
                }
              : null,
          totalResults: results.length,
          results,
        };
      }),
  );

  server.registerTool(
    'tuvi_verify_citations',
    {
      title: 'Kiểm chứng căn cứ bài luận',
      description:
        'Bắt buộc gọi trước khi trả lời người dùng: kiểm chứng mọi trích dẫn [[Tên sao|Tên cung]], câu nêu vị trí sao, độ sáng sao và cung Thân đối chiếu với lá số xác định.',
      inputSchema: z.object({
        ...birthFields,
        text: z
          .string()
          .min(1)
          .describe('Toàn bộ bản nháp bài luận cần kiểm chứng căn cứ [[Tên sao|Tên cung]]'),
      }),
      annotations: READ_ONLY_ANNOTATIONS,
    },
    (params) =>
      runTool(() => {
        const chart = chartFromBirth(params);
        return {
          rulesetVersion: RULESET_VERSION,
          ...verifyReadingGrounding(chart, params.text),
        };
      }),
  );

  // ==================== 6 RESOURCES ====================

  server.registerResource(
    'rules-current',
    'tuvi://rules/current',
    {
      title: 'Bộ quy tắc an sao AstroTuVi hiện hành',
      description: 'Phiên bản ruleset, thống kê và toàn bộ 14 quy tắc chuẩn Nam phái Thái Thứ Lang.',
      mimeType: 'application/json',
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify(
            {
              version: RULESET_VERSION,
              summary: getRulesetSummary(),
              rules: TUVI_RULESET,
            },
            null,
            2,
          ),
        },
      ],
    }),
  );

  server.registerResource(
    'knowledge-catalog',
    'tuvi://knowledge/catalog',
    {
      title: 'Mục lục kho tri thức Tử Vi',
      description: 'Danh mục tóm tắt sao, cung, cách cục và chủ đề trong AstroTuVi.',
      mimeType: 'application/json',
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify(listKnowledgeCatalog(), null, 2),
        },
      ],
    }),
  );

  server.registerResource(
    'knowledge-stars',
    'tuvi://knowledge/stars',
    {
      title: 'Kho tri thức sao Tử Vi',
      description: 'Giải thích phổ thông và chuyên sâu cho hệ thống sao bản mệnh, phụ tinh, Tứ Hóa và sao lưu.',
      mimeType: 'application/json',
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify(STAR_KNOWLEDGE, null, 2),
        },
      ],
    }),
  );

  server.registerResource(
    'knowledge-palaces',
    'tuvi://knowledge/palaces',
    {
      title: 'Kho tri thức 12 cung và cung Thân',
      description: 'Chức năng và ý nghĩa đọc cung ở cấp độ phổ thông và chuyên sâu.',
      mimeType: 'application/json',
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify(PALACE_KNOWLEDGE, null, 2),
        },
      ],
    }),
  );

  server.registerResource(
    'knowledge-patterns',
    'tuvi://knowledge/patterns',
    {
      title: 'Danh mục cách cục Tử Vi',
      description: 'Các cách cục được nhận diện xác định trên lá số cùng điều kiện và nguồn tham khảo.',
      mimeType: 'application/json',
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify(PATTERN_CATALOG, null, 2),
        },
      ],
    }),
  );

  server.registerResource(
    'skills-interpretation',
    'tuvi://skills/interpretation',
    {
      title: 'SKILL.md — Quy trình luận giải AstroTuVi',
      description: 'Hướng dẫn chuẩn về nguyên tắc cốt lõi, thông tin sinh, thứ tự gọi tools và kiểm chứng căn cứ.',
      mimeType: 'text/markdown',
    },
    (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'text/markdown',
          text: loadSkillMarkdown(),
        },
      ],
    }),
  );

  // ==================== 2 PROMPTS ====================

  server.registerPrompt(
    'tuvi_interpret_chart',
    {
      title: 'Luận giải lá số Tử Vi có căn cứ',
      description:
        'Tạo prompt luận giải hoàn chỉnh (đã ẩn danh PII) dựa trên dữ kiện lá số xác định và quy tắc trích dẫn [[Tên sao|Tên cung]].',
      argsSchema: z.object({
        dob: z.string().describe('Ngày sinh dương lịch (YYYY-MM-DD hoặc DD/MM/YYYY)'),
        hour: z.enum(HOUR_KEYS).describe('Mã giờ sinh (ty, suu, dan, mao, thin, ty_snake, ngo, mui, than, dau, tuat, hoi)'),
        gender: z.enum(GENDERS).describe('Giới tính: "Nam giới" hoặc "Nữ giới"'),
        viewYear: z.string().optional().describe('Năm xem dương lịch (4 chữ số, mặc định năm hiện tại)'),
        kind: z.enum(READING_KINDS).optional().describe('Loại bài luận: holistic (mặc định), palace, self, deep'),
        topic: z.string().optional().describe('Mã cung / chủ đề / câu hỏi sâu (để trống nếu holistic)'),
      }),
    },
    (args) => {
      const viewYear = parsePromptViewYear(args.viewYear);
      const kind: ReadingKind = args.kind ?? 'holistic';
      const topic = args.topic?.trim() ?? '';
      const chart = chartFromBirth({
        dob: args.dob,
        hour: args.hour,
        gender: args.gender,
        viewYear,
      });
      const resolved = resolveReading(
        { kind, topic },
        chart.info.viewYear,
        (id) => chart.palaces.find((p) => p.id === id)?.name ?? '',
      );
      if (!resolved) {
        throw new Error(`Yêu cầu luận giải không hợp lệ: kind="${kind}", topic="${topic}".`);
      }
      const prompt = anonymize(readingPrompt(chart, kind, resolved));
      return {
        description: `Prompt luận giải ${resolved.title} (năm xem ${chart.info.viewYear})`,
        messages: [
          {
            role: 'user' as const,
            content: {
              type: 'text' as const,
              text: `${prompt.system}\n\n---\n\n${prompt.messages[0].text}`,
            },
          },
        ],
      };
    },
  );

  server.registerPrompt(
    'tuvi_answer_question',
    {
      title: 'Hỏi đáp về lá số Tử Vi',
      description:
        'Tạo prompt hỏi đáp ngắn gọn (đã ẩn danh PII) bám sát dữ kiện lá số và quy tắc an toàn của AstroTuVi.',
      argsSchema: z.object({
        dob: z.string().describe('Ngày sinh dương lịch (YYYY-MM-DD hoặc DD/MM/YYYY)'),
        hour: z.enum(HOUR_KEYS).describe('Mã giờ sinh (ty, suu, dan, mao, thin, ty_snake, ngo, mui, than, dau, tuat, hoi)'),
        gender: z.enum(GENDERS).describe('Giới tính: "Nam giới" hoặc "Nữ giới"'),
        viewYear: z.string().optional().describe('Năm xem dương lịch (4 chữ số, mặc định năm hiện tại)'),
        question: z.string().min(1).describe('Câu hỏi về lá số cần giải đáp'),
      }),
    },
    (args) => {
      const viewYear = parsePromptViewYear(args.viewYear);
      const chart = chartFromBirth({
        dob: args.dob,
        hour: args.hour,
        gender: args.gender,
        viewYear,
      });
      const question = args.question.trim().slice(0, 600);
      if (!question) throw new Error('Thiếu nội dung câu hỏi.');
      const prompt = anonymize(chatPrompt(chart, [{ role: 'user', text: question }]));
      return {
        description: `Hỏi đáp lá số Tử Vi (năm xem ${chart.info.viewYear})`,
        messages: [
          {
            role: 'user' as const,
            content: {
              type: 'text' as const,
              text: `${prompt.system}\n\n---\n\nCâu hỏi của chủ lá số: ${prompt.messages[0].text}`,
            },
          },
        ],
      };
    },
  );

  return server;
}

// ==================== HTTP TRANSPORT & SECRET PATH ====================

const tuviCode = (secret: string) =>
  createHmac('sha256', secret).update('mcp:tuvi').digest('base64url');

/** Đường dẫn MCP AstroTuVi có chữ ký HMAC-SHA256 khi dùng trên HTTP công khai. */
export const tuviMcpPath = (secret: string): string => `/mcp/tuvi/${tuviCode(secret)}`;

function verifyTuviCode(secret: string, given: string): boolean {
  const want = Buffer.from(tuviCode(secret));
  const got = Buffer.from(given);
  return want.length === got.length && timingSafeEqual(want, got);
}

/**
 * Middleware Express cho `/mcp/tuvi` và `/mcp/tuvi/:code`.
 * - Khi có `secret`: `/mcp/tuvi/:code` bắt buộc khớp HMAC (timingSafeEqual); `/mcp/tuvi` chỉ mở khi `allowPublic === true`.
 * - Khi không có `secret`: `/mcp/tuvi` mở không cần mã; mọi `/mcp/tuvi/:code` đều trả 404.
 */
export function tuviMcpEndpoint(options?: {
  secret?: string;
  allowPublic?: boolean;
}): (req: Request, res: Response) => Promise<void> {
  const secret = options?.secret?.trim() || undefined;
  const allowPublic = options?.allowPublic === true;
  const handler = createMcpHandler(() => buildAstroTuViMcpServer());

  return async (req: Request, res: Response) => {
    const rawCode = req.params.code;
    if (rawCode !== undefined) {
      if (!secret || !verifyTuviCode(secret, String(rawCode))) {
        res.status(404).json({ error: 'Không tìm thấy.' });
        return;
      }
    } else if (secret && !allowPublic) {
      res.status(404).json({ error: 'Không tìm thấy.' });
      return;
    }

    const abort = new AbortController();
    res.on('close', () => abort.abort());
    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) {
      if (typeof value === 'string' && name !== 'content-length') headers.set(name, value);
    }

    const url = `${req.protocol}://${req.get('host')}/mcp/tuvi`;
    const body =
      req.method === 'POST'
        ? typeof req.body === 'string'
          ? req.body
          : JSON.stringify(req.body ?? {})
        : undefined;

    const response = await handler.fetch(
      new Request(url, {
        method: req.method,
        headers,
        signal: abort.signal,
        ...(body !== undefined && { body }),
      }),
    );

    res.status(response.status);
    response.headers.forEach((value, name) => res.setHeader(name, value));
    res.setHeader('Cache-Control', 'no-store');
    if (!response.body) {
      res.end();
      return;
    }
    Readable.fromWeb(response.body as unknown as NodeStream)
      .on('error', () => res.destroy())
      .pipe(res);
  };
}
