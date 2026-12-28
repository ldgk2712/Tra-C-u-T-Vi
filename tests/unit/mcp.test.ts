import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';
import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import type { Ai } from '../../server/ai/gateway';
import { createApp } from '../../server/app';
import { memoryDocuments } from '../../server/db';
import { tuviMcpPath } from '../../server/mcp/astrotuviMcp';
import { mcpPath } from '../../server/queue/mcp';
import { ReadingQueue, type Job } from '../../server/queue/queue';
import { memoryCache } from '../../server/readingCache';
import { chartContext } from '../../src/core/aiContext';
import { generateChart } from '../../src/core/chart';
import { RULESET_VERSION } from '../../src/core/rules';
import type { BirthInput, Chart } from '../../src/core/types';

const SECRET = 'bi-mat-astrotuvi-mcp-test-hon-32-ky-tu';
const EXPECTED_TOOLS = [
  'tuvi_get_decadal_overview',
  'tuvi_get_horoscope',
  'tuvi_get_natal_chart',
  'tuvi_get_palace_detail',
  'tuvi_get_topic_palaces',
  'tuvi_get_yearly_overview',
  'tuvi_lookup_knowledge',
  'tuvi_verify_citations',
];
const EXPECTED_RESOURCES = [
  'tuvi://knowledge/catalog',
  'tuvi://knowledge/palaces',
  'tuvi://knowledge/patterns',
  'tuvi://knowledge/stars',
  'tuvi://rules/current',
  'tuvi://skills/interpretation',
];
const EXPECTED_PROMPTS = ['tuvi_answer_question', 'tuvi_interpret_chart'];

const sampleBirth: BirthInput = {
  name: '',
  dob: '1990-05-15',
  hour: 'thin',
  gender: 'Nam giới',
  viewYear: 2026,
};

const closers: (() => void)[] = [];
after(() => closers.forEach((c) => c()));

async function startServer(options: { mcpSecret?: string; publicTuviMcp?: boolean; withQueue?: boolean } = {}) {
  const ai: Ai = {
    configured: true,
    stream: async function* () {
      yield { t: 'ok' };
      yield { model: 'test' };
    },
  };
  const cache = memoryCache();
  const queue = options.withQueue
    ? new ReadingQueue({
        jobs: memoryDocuments<Job>(),
        settings: memoryDocuments(),
        cache,
        ai,
        log: () => {},
      })
    : undefined;
  const server = createApp({
    ai,
    cache,
    queue,
    mcpSecret: options.mcpSecret,
    publicTuviMcp: options.publicTuviMcp,
    projectId: 'demo',
    loadKeys: 'emulator',
  }).listen(0);
  closers.push(() => server.close());
  await new Promise((resolve) => server.once('listening', resolve));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { url };
}

async function connectClient(endpointUrl: string) {
  const client = new Client({ name: 'astrotuvi-test-client', version: '1.0.0' });
  await client.connect(new StreamableHTTPClientTransport(new URL(endpointUrl)));
  return client;
}

async function callToolJson(client: Client, name: string, args: Record<string, unknown>) {
  const result = await client.callTool({ name, arguments: args });
  const text = (result.content as { type: string; text: string }[])[0]?.text ?? '';
  return {
    isError: result.isError === true,
    text,
    json: result.isError === true ? null : (JSON.parse(text) as Record<string, unknown>),
  };
}

test('AstroTuVi MCP công khai (/mcp/tuvi): đủ 8 tools, 6 resources, 2 prompts và xử lý lỗi đầu vào', async () => {
  const { url } = await startServer();
  const client = await connectClient(`${url}/mcp/tuvi`);

  try {
    // 1. Đủ đúng 8 tools
    const tools = (await client.listTools()).tools.map((t) => t.name).sort();
    assert.deepEqual(tools, EXPECTED_TOOLS);

    // 2. Đủ đúng 6 resources và đọc thành công cả 6
    const resources = (await client.listResources()).resources.map((r) => r.uri).sort();
    assert.deepEqual(resources, EXPECTED_RESOURCES);
    for (const uri of EXPECTED_RESOURCES) {
      const res = await client.readResource({ uri });
      assert.equal(res.contents.length, 1, uri);
      const first = res.contents[0] as { text?: string; mimeType?: string };
      assert.ok(first.text && first.text.length > 50, `Resource ${uri} rỗng`);
      if (uri.endsWith('/interpretation')) {
        assert.equal(first.mimeType, 'text/markdown');
        assert.match(first.text, /tuvi_verify_citations/);
      } else {
        assert.equal(first.mimeType, 'application/json');
        assert.doesNotThrow(() => JSON.parse(first.text!));
      }
    }

    // 3. Đủ đúng 2 prompts, có căn cứ và ẩn danh PII
    const prompts = (await client.listPrompts()).prompts.map((p) => p.name).sort();
    assert.deepEqual(prompts, EXPECTED_PROMPTS);

    const interpret = await client.getPrompt({
      name: 'tuvi_interpret_chart',
      arguments: { dob: '1990-05-15', hour: 'thin', gender: 'Nam giới', viewYear: '2026', kind: 'holistic' },
    });
    const interpretText = (interpret.messages[0].content as { text: string }).text;
    assert.match(interpretText, /## Cung Mệnh \(Kỷ Sửu\)/);
    assert.doesNotMatch(interpretText, /1990-05-15/);

    const answer = await client.getPrompt({
      name: 'tuvi_answer_question',
      arguments: {
        dob: '1990-05-15',
        hour: 'thin',
        gender: 'Nam giới',
        viewYear: '2026',
        question: 'Tôi tên là Trần Minh Anh, số 0912 345 678. Cung Mệnh có sao Thiên Cơ nói gì?',
      },
    });
    const answerText = (answer.messages[0].content as { text: string }).text;
    assert.match(answerText, /Tôi tên là \[tên\], số \[số\]/);
    assert.match(answerText, /Thiên Cơ/);
    assert.doesNotMatch(answerText, /Trần Minh Anh|0912 345 678/);

    // 4. Gọi đủ cả 8 tools với dữ liệu hợp lệ
    const birthArgs = { dob: '1990-05-15', hour: 'thin', gender: 'Nam giới', viewYear: 2026 };

    const natal = await callToolJson(client, 'tuvi_get_natal_chart', { ...birthArgs, includeKnowledge: true });
    assert.equal(natal.isError, false);
    assert.equal(natal.json?.rulesetVersion, RULESET_VERSION);
    assert.ok(Array.isArray(natal.json?.palaceKnowledge));

    const palace = await callToolJson(client, 'tuvi_get_palace_detail', {
      ...birthArgs,
      palace: 'Mệnh',
      level: 'advanced',
    });
    assert.equal(palace.isError, false);
    assert.equal((palace.json?.palace as { name: string }).name, 'Mệnh');

    const horo = await callToolJson(client, 'tuvi_get_horoscope', { ...birthArgs, level: 'advanced' });
    assert.equal(horo.isError, false);
    assert.equal(horo.json?.viewYear, 2026);
    assert.equal((horo.json?.luuNienTuHoa as unknown[]).length, 4);

    // Hồi quy: khoiVietCanh = 'ngo_dan' phải giữ nguyên cho L.Thiên Khôi/Việt năm Canh (2020)
    const horoCanh = await callToolJson(client, 'tuvi_get_horoscope', {
      dob: '1990-05-15',
      hour: 'thin',
      gender: 'Nam giới',
      viewYear: 2020,
      khoiVietCanh: 'ngo_dan',
    });
    assert.equal(horoCanh.isError, false);
    const annualGroups = horoCanh.json?.annualStarsByPalace as Array<{
      branch: number;
      stars: string[];
    }>;
    const findAnnualBranch = (starName: string) =>
      annualGroups.find((g) => g.stars.includes(starName))?.branch;
    assert.equal(findAnnualBranch('L.Thiên Khôi'), 6);
    assert.equal(findAnnualBranch('L.Thiên Việt'), 2);

    const decadal = await callToolJson(client, 'tuvi_get_decadal_overview', { ...birthArgs, ageOrOrder: 1 });
    assert.equal(decadal.isError, false);
    assert.equal((decadal.json?.timeline as unknown[]).length, 12);

    const yearly = await callToolJson(client, 'tuvi_get_yearly_overview', {
      ...birthArgs,
      fromYear: 2026,
      toYear: 2030,
    });
    assert.equal(yearly.isError, false);
    assert.equal((yearly.json?.years as unknown[]).length, 5);

    const topic = await callToolJson(client, 'tuvi_get_topic_palaces', { ...birthArgs, topicId: 'su-nghiep' });
    assert.equal(topic.isError, false);
    assert.equal((topic.json?.topic as { id: string }).id, 'su-nghiep');

    const lookup = await callToolJson(client, 'tuvi_lookup_knowledge', {
      category: 'star',
      query: 'Thiên Cơ',
      level: 'advanced',
    });
    assert.equal(lookup.isError, false);
    assert.ok((lookup.json?.totalResults as number) >= 1);

    const verify = await callToolJson(client, 'tuvi_verify_citations', {
      ...birthArgs,
      text: 'Cung Mệnh có [[Thiên Cơ|Mệnh]].',
    });
    assert.equal(verify.isError, false);
    assert.equal(verify.json?.valid, true);

    // 5. Tùy chọn v2.2.0: calendarSource, menhChuMode, thanChuMode
    const v22 = await callToolJson(client, 'tuvi_get_natal_chart', {
      dob: '1984-06-15',
      hour: 'thin',
      gender: 'Nam giới',
      viewYear: 2026,
      calendarSource: 'astronomical_utc7',
      menhChuMode: 'menh_branch_khuc',
      thanChuMode: 'ty_linh',
    });
    assert.equal(v22.isError, false);
    assert.equal((v22.json?.info as { thanChu: string }).thanChu, 'Linh Tinh');

    const v22Date = await callToolJson(client, 'tuvi_get_natal_chart', {
      dob: '2054-05-07',
      hour: 'ty',
      gender: 'Nam giới',
      viewYear: 2054,
      calendarSource: 'astronomical_utc7',
    });
    assert.equal(v22Date.isError, false);
    assert.deepEqual((v22Date.json?.info as { lunar: unknown }).lunar, {
      day: 30,
      month: 3,
      year: 2054,
      leap: false,
    });

    // 6. Đầu vào sai ngày trả isError: true (không crash)
    const badDate = await callToolJson(client, 'tuvi_get_natal_chart', {
      dob: '1990-02-31',
      hour: 'thin',
      gender: 'Nam giới',
      viewYear: 2026,
    });
    assert.equal(badDate.isError, true);
    assert.match(badDate.text, /Tháng 2\/1990 không có ngày 31/);
  } finally {
    await client.close();
  }
});

test('AstroTuVi MCP bảo mật HMAC (/mcp/tuvi/:code): đúng mã 200, sai mã 404, chặn /mcp/tuvi khi publicTuviMcp=false', async () => {
  const { url } = await startServer({ mcpSecret: SECRET, publicTuviMcp: false });
  const rpcBody = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' });

  // /mcp/tuvi bị chặn 404 khi có mcpSecret và publicTuviMcp=false
  const pubRes = await fetch(`${url}/mcp/tuvi`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: rpcBody,
  });
  assert.equal(pubRes.status, 404);

  // Sai mã HMAC bị chặn 404
  const badRes = await fetch(`${url}/mcp/tuvi/sai-ma-hmac`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: rpcBody,
  });
  assert.equal(badRes.status, 404);

  // Đúng mã HMAC kết nối thành công và đủ 8 tools
  const client = await connectClient(url + tuviMcpPath(SECRET));
  try {
    const tools = (await client.listTools()).tools.map((t) => t.name).sort();
    assert.deepEqual(tools, EXPECTED_TOOLS);
  } finally {
    await client.close();
  }
});

test('nhất quán 100% xuyên suốt 5 lớp: Engine ↔ REST /api/v1/chart ↔ MCP tuvi_get_natal_chart ↔ chartContext ↔ tuvi_verify_citations', async () => {
  const { url } = await startServer();

  // Lớp 1: Calculation Engine trực tiếp
  const engineChart = generateChart(sampleBirth);
  const engineContext = chartContext(engineChart);

  // Lớp 2: REST Backend /api/v1/chart
  const restRes = await fetch(`${url}/api/v1/chart`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      birth: { dob: sampleBirth.dob, hour: sampleBirth.hour, gender: sampleBirth.gender },
      viewYear: sampleBirth.viewYear,
      level: 'beginner',
    }),
  });
  assert.equal(restRes.status, 200);
  const restBody = (await restRes.json()) as {
    rulesetVersion: string;
    chart: Chart;
    patterns: { id: string; branch: number }[];
  };
  assert.equal(restBody.rulesetVersion, RULESET_VERSION);
  assert.deepEqual(restBody.chart, engineChart);

  // Lớp 3 & 4 & 5: MCP Server + AI Context + Citation Verifier
  const client = await connectClient(`${url}/mcp/tuvi`);
  try {
    const mcpNatal = await callToolJson(client, 'tuvi_get_natal_chart', {
      dob: sampleBirth.dob,
      hour: sampleBirth.hour,
      gender: sampleBirth.gender,
      viewYear: sampleBirth.viewYear,
      level: 'beginner',
    });
    assert.equal(mcpNatal.isError, false);
    assert.equal(mcpNatal.json?.rulesetVersion, RULESET_VERSION);

    // AI Context trùng khớp tuyệt đối từng ký tự
    assert.equal(mcpNatal.json?.context, engineContext);

    // Mọi trường info không PII trùng khớp 100%
    const mcpInfo = mcpNatal.json?.info as Record<string, unknown>;
    for (const key of [
      'gender',
      'hour',
      'lunar',
      'yearCanChi',
      'monthCanChi',
      'dayCanChi',
      'hourCanChi',
      'viewYear',
      'viewYearCanChi',
      'age',
      'amDuong',
      'amDuongLy',
      'menh',
      'menhElement',
      'cuc',
      'cucNumber',
      'cucElement',
      'cucMenhRelation',
      'menhChu',
      'thanChu',
    ] as const) {
      assert.deepEqual(mcpInfo[key], engineChart.info[key], `Lệch trường info.${key}`);
    }

    // Cách cục phát hiện giữa REST và MCP khớp 100%
    const mcpPatterns = (mcpNatal.json?.detectedPatterns as { id: string; branch: number }[]).map((p) => `${p.id}@${p.branch}`);
    const restPatterns = restBody.patterns.map((p) => `${p.id}@${p.branch}`);
    assert.deepEqual(mcpPatterns, restPatterns);

    // Dựng bài dẫn đủ cả 14 chính tinh + L.Thái Tuế từ Engine và kiểm chứng qua MCP tuvi_verify_citations
    const mainCitations = engineChart.palaces.flatMap((p) =>
      p.mainStars.map((s) => `[[${s.name}|${p.name}]]`),
    );
    const lttPalace = engineChart.palaces.find((p) => p.annualStars.some((s) => s.name === 'L.Thái Tuế'))!;
    const groundedDraft = `Danh sách chính tinh bản mệnh: ${mainCitations.join(', ')} và lưu niên [[L.Thái Tuế|${lttPalace.name}]].`;

    const verifiedOk = await callToolJson(client, 'tuvi_verify_citations', {
      dob: sampleBirth.dob,
      hour: sampleBirth.hour,
      gender: sampleBirth.gender,
      viewYear: sampleBirth.viewYear,
      text: groundedDraft,
    });
    assert.equal(verifiedOk.isError, false);
    assert.equal(verifiedOk.json?.valid, true);
    const okStats = verifiedOk.json?.citations as { total: number; verified: number; wrong: unknown[] };
    assert.equal(okStats.total, 15);
    assert.equal(okStats.verified, 15);
    assert.equal(okStats.wrong.length, 0);

    // Bịa sai một căn cứ phải bị tuvi_verify_citations bắt ngay
    const tuViPalace = engineChart.palaces.find((p) => p.mainStars.some((s) => s.name === 'Tử Vi'))!;
    const wrongPalace = engineChart.palaces.find((p) => p.branch !== tuViPalace.branch)!;
    const verifiedBad = await callToolJson(client, 'tuvi_verify_citations', {
      dob: sampleBirth.dob,
      hour: sampleBirth.hour,
      gender: sampleBirth.gender,
      viewYear: sampleBirth.viewYear,
      text: `${groundedDraft} Bịa thêm [[Tử Vi|${wrongPalace.name}]].`,
    });
    assert.equal(verifiedBad.isError, false);
    assert.equal(verifiedBad.json?.valid, false);
    assert.equal((verifiedBad.json?.citations as { wrong: unknown[] }).wrong.length, 1);
  } finally {
    await client.close();
  }
});

test('hồi quy route MCP: bật đồng thời queue + mcpSecret, /mcp/claude/:code giữ nguyên 3 tool hàng đợi và /mcp/tuvi/:code mở 8 tool miền', async () => {
  const { url } = await startServer({ mcpSecret: SECRET, withQueue: true });
  const claudeClient = await connectClient(url + mcpPath(SECRET, 'claude'));
  const tuviClient = await connectClient(url + tuviMcpPath(SECRET));

  try {
    const claudeTools = (await claudeClient.listTools()).tools.map((t) => t.name).sort();
    assert.deepEqual(claudeTools, ['next_request', 'queue_status', 'submit_reading']);

    const tuviTools = (await tuviClient.listTools()).tools.map((t) => t.name).sort();
    assert.deepEqual(tuviTools, EXPECTED_TOOLS);
  } finally {
    await claudeClient.close();
    await tuviClient.close();
  }
});
