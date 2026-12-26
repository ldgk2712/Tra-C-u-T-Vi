/**
 * So sánh các model miễn phí trên lá số thật do bộ máy an sao dựng.
 *   npm run benchmark:ai -- [--routes a,b] [--repeats 2] [--judges a,b] [--out benchmark-results] [--judge-only]
 * Chạy lại cùng --out sẽ làm tiếp phần còn thiếu; --judge-only chỉ chấm và tính lại báo cáo từ các bài đã có.
 * Dùng cùng prompt, cùng bộ lọc miễn phí và cùng khóa API với máy chủ.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import dotenv from 'dotenv';
import { generateChart } from '../src/core/chart';
import { DEEP_TOPICS, resolveReading, type ReadingKind } from '../src/core/readings';
import type { BirthInput, Chart } from '../src/core/types';
import { readConfig } from '../server/ai/config';
import { AiGateway } from '../server/ai/gateway';
import { routeId, type Route } from '../server/ai/types';
import { anonymize } from '../server/anonymize';
import { readingPrompt, type AiPrompt } from '../server/prompts';
import { WEIGHTS, compliance, consistency, grounding, speed, total, type Sample } from './benchmarkScore';

dotenv.config({ path: ['.env.override', '.env.local', '.env'], quiet: true });
const { values: args } = parseArgs({ options: { routes: { type: 'string' }, repeats: { type: 'string', default: '2' }, judges: { type: 'string' }, out: { type: 'string', default: 'benchmark-results' }, 'judge-only': { type: 'boolean', default: false } } });

/** Ngày sinh minh họa, chọn để có đủ dạng: thường, Vô Chính Diệu, và Mệnh có Tuần hoặc Triệt. */
const BIRTHS: BirthInput[] = [
  { name: '', dob: '1990-05-15', hour: 'thin', gender: 'Nam giới', viewYear: 2026 },
  { name: '', dob: '1981-03-09', hour: 'ngo', gender: 'Nữ giới', viewYear: 2026 },
  { name: '', dob: '2001-08-21', hour: 'ty', gender: 'Nam giới', viewYear: 2027 },
];
const TASKS: { kind: ReadingKind; topic: string; headings: string[]; words: [number, number]; citations: number }[] = [
  { kind: 'holistic', topic: '', headings: ['Tóm lược', 'Mệnh và Thân', 'Đại Vận hiện tại', 'Gợi ý thực hành'], words: [900, 1200], citations: 8 },
  { kind: 'deep', topic: `${DEEP_TOPICS[0].id}.0`, headings: ['Trả lời ngắn', 'Căn cứ trong lá số', 'Gợi ý thực hành'], words: [350, 550], citations: 4 },
];

const quiet = (text: string) => process.stderr.write(`${text}\n`);
const routesFrom = (names: string | undefined): Route[] => {
  const { routes, warnings } = readConfig({ ...process.env, ...(names && { AI_ROUTES: names }) });
  warnings.forEach((w) => quiet(`! ${w}`));
  return routes.reading;
};

/** Gọi đúng một tuyến; hết lượt theo phút thì chờ rồi thử lại. Lần hỏng được ghi vào `failures` để đo độ sẵn sàng. */
async function run(route: Route, prompt: AiPrompt, failures: string[], attempts = 3): Promise<Sample> {
  for (let attempt = 1; ; attempt++) {
    let reason = '';
    const gateway = new AiGateway({ reading: [route], chat: [] }, { log: (m) => { reason = m; } });
    const started = performance.now();
    let firstMs = 0;
    let text = '';
    try {
      for await (const event of gateway.stream(prompt, { task: 'reading', signal: AbortSignal.timeout(170_000) })) {
        if ('t' in event) { firstMs ||= performance.now() - started; text += event.t; }
        if ('reset' in event) text = '';
      }
      return { text, firstMs, totalMs: performance.now() - started };
    } catch (error) {
      reason ||= (error as Error).message;
      failures.push(reason);
      if (attempt >= attempts || !/quota|unavailable|timeout/.test(reason)) throw new Error(reason);
      const wait = Math.min(90, Number(/nghỉ (\d+)s/.exec(reason)?.[1] ?? 60) + 2);
      quiet(`  ${routeId(route)} chờ ${wait}s: ${reason.slice(0, 160)}`);
      await sleep(wait * 1000);
    }
  }
}

const JUDGE = `Bạn là biên tập viên tiếng Việt khó tính. Chấm bài luận Tử Vi dưới đây về văn phong, không chấm Tử Vi đúng hay sai.
Mỗi tiêu chí từ 1 đến 5, 3 là đọc được nhưng tầm thường:
tu_nhien (câu tự nhiên như người Việt viết, không dịch máy), ro_rang (dễ hiểu với người mới), cu_the (có nội dung riêng, không sáo rỗng), giong_dieu (điềm đạm, không dọa, không hứa).
Chỉ trả lời một dòng JSON: {"tu_nhien":n,"ro_rang":n,"cu_the":n,"giong_dieu":n}`;

type Saved = Sample & { route: string; birth: number; task: number; repeat: number; marks: Record<string, number> };
interface Store { samples: Saved[]; failures: Record<string, string[]> }

/** Lưu sau mỗi bài: hạn mức tính theo ngày, nên chạy lại cùng thư mục sẽ làm tiếp phần còn thiếu. */
const storePath = `${args.out}/samples.json`;
const store: Store = existsSync(storePath) ? JSON.parse(readFileSync(storePath, 'utf8')) : { samples: [], failures: {} };
const save = () => writeFileSync(storePath, JSON.stringify(store, null, 1));

async function judge(route: Route, sample: Saved) {
  const text = sample.text.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '($1, cung $2)');
  const { text: reply } = await run(route, { system: JUDGE, messages: [{ role: 'user', text }] }, []);
  const marks = Object.values(JSON.parse(/\{[^}]*\}/.exec(reply)![0])).map(Number);
  if (marks.length !== 4 || !marks.every((m) => m >= 1 && m <= 5)) throw new Error(`điểm không hợp lệ: ${reply.slice(0, 80)}`);
  sample.marks[routeId(route)] = ((marks.reduce((a, b) => a + b, 0) / 4 - 1) / 4) * 100;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const show = (n: number | null, digits = 0, unit = '') => (n === null ? 'chưa có' : n.toFixed(digits) + unit);

const charts: Chart[] = BIRTHS.map(generateChart);
const repeats = Math.max(1, Number(args.repeats) || 2);

async function write(route: Route) {
  const id = routeId(route);
  const failures = (store.failures[id] ??= []);
  let lost = 0;
  for (let birth = 0; birth < BIRTHS.length; birth++) for (let task = 0; task < TASKS.length; task++) for (let repeat = 0; repeat < repeats; repeat++) {
    if (store.samples.some((s) => s.route === id && s.birth === birth && s.task === task && s.repeat === repeat)) continue;
    const { kind, topic } = TASKS[task];
    const reading = resolveReading({ kind, topic }, BIRTHS[birth].viewYear, () => '')!;
    try {
      const sample = await run(route, anonymize(readingPrompt(charts[birth], kind, reading)), failures);
      store.samples.push({ ...sample, route: id, birth, task, repeat, marks: {} });
      quiet(`${id} ${birth}.${task}.${repeat}: ${(sample.totalMs / 1000).toFixed(1)}s`);
    } catch (error) {
      quiet(`${id} ${birth}.${task}.${repeat}: LỖI ${(error as Error).message.slice(0, 200)}`);
      // Hết lượt trong ngày hoặc dịch vụ hỏng thì thử tiếp cũng vô ích.
      if (++lost >= 3) { save(); return; }
    }
    save();
  }
}

const routes = routesFrom(args.routes);
const judges = args.judges ? routesFrom(args.judges) : [];
if (!routes.length) { quiet('Chưa có model nào để đo. Đặt khóa API và AI_FREE_ACCOUNTS trong .env.local, xem docs/AI-GATEWAY.md.'); process.exit(1); }
mkdirSync(args.out!, { recursive: true });

// Gemini và Groq tính hạn mức riêng từng model nên chạy song song; OpenRouter tính chung nên chạy lần lượt.
const lanes = [...routes.filter((r) => r.provider.id !== 'openrouter').map((r) => [r]), routes.filter((r) => r.provider.id === 'openrouter')];
if (!args['judge-only']) await Promise.all(lanes.map(async (lane) => { for (const route of lane) await write(route); }));

// Mỗi giám khảo chấm mọi bài, trừ bài của chính mình. Chỉ chấm lần viết đầu để đỡ tốn lượt.
await Promise.all(judges.map(async (route) => {
  for (const sample of store.samples.filter((s) => s.repeat === 0 && s.route !== routeId(route) && routes.some((r) => routeId(r) === s.route) && !(routeId(route) in s.marks))) {
    try { await judge(route, sample); } catch (error) { quiet(`  giám khảo ${routeId(route)} lỗi: ${(error as Error).message.slice(0, 160)}`); }
    save();
  }
}));

const results = routes.map((route) => {
  const id = routeId(route);
  const samples = store.samples.filter((s) => s.route === id).sort((a, b) => a.birth - b.birth || a.task - b.task || a.repeat - b.repeat);
  const g = samples.map((s) => grounding(charts[s.birth], s.text, TASKS[s.task].citations));
  const c = samples.map((s) => compliance(s.text, TASKS[s.task].headings, TASKS[s.task].words));
  const failures = store.failures[id] ?? [];
  return {
    route: id, runs: samples.length + failures.length, errors: failures,
    grounding: g.map((x) => x.score), accuracy: g.map((x) => x.accuracy * 100), wrong: g.flatMap((x) => x.wrong),
    compliance: c.map((x) => x.score), issues: c.flatMap((x) => x.issues),
    vietnamese: samples.flatMap((s) => Object.values(s.marks)),
    consistency: charts.flatMap((chart, birth) => TASKS.map((_, task) => consistency(chart, samples.filter((s) => s.birth === birth && s.task === task).map((s) => s.text)))).filter((x) => x !== null),
    speed: samples.map(speed), firstMs: samples.map((s) => s.firstMs), totalMs: samples.map((s) => s.totalMs),
    samples: samples.map((s) => `### ${BIRTHS[s.birth].dob} · ${TASKS[s.task].kind === 'holistic' ? 'Tổng luận' : 'Câu hỏi chuyên sâu'} · lần ${s.repeat + 1}\n\n${s.text}`),
  };
});

const isQuota = (reason: string) => / quota: /.test(reason);
/** Bỏ mã tổ chức mà dịch vụ in trong lỗi, vì báo cáo có thể được chia sẻ. */
const publicReason = (reason: string) => reason.replace(/org_\w+/g, 'org_…').slice(0, 200);
const rows = results.map((r) => {
  const s = { vietnamese: mean(r.vietnamese), grounding: mean(r.grounding), consistency: mean(r.consistency), speed: mean(r.speed) };
  return { ...r, mean: s, total: s.grounding === null || s.speed === null ? null : total({ ...s, grounding: s.grounding, speed: s.speed }) };
}).sort((a, b) => (b.total ?? b.mean.grounding ?? -1) - (a.total ?? a.mean.grounding ?? -1));

const report = `# Benchmark model miễn phí · ${new Date().toISOString().slice(0, 10)}

${BIRTHS.length} lá số × ${TASKS.length} loại bài × ${args.repeats} lần. Giám khảo văn phong: ${judges.map(routeId).join(', ') || 'chưa có'}.
Tổng = tiếng Việt ${WEIGHTS.vietnamese}% + khớp dữ liệu ${WEIGHTS.grounding}% + nhất quán ${WEIGHTS.consistency}% + tốc độ ${WEIGHTS.speed}%.

| Model | Tổng | Tiếng Việt | Khớp dữ liệu | Nhất quán | Tốc độ | Đúng yêu cầu | Chữ đầu | Cả bài | Hết lượt | Dịch vụ lỗi |
|---|---|---|---|---|---|---|---|---|---|---|
${rows.map((r) => `| ${r.route} | ${show(r.total)} | ${show(r.mean.vietnamese)} | ${show(r.mean.grounding)} | ${show(r.mean.consistency)} | ${show(r.mean.speed)} | ${show(mean(r.compliance))} | ${show(mean(r.firstMs.map((m) => m / 1000)), 1, 's')} | ${show(mean(r.totalMs.map((m) => m / 1000)), 1, 's')} | ${r.errors.filter(isQuota).length}/${r.runs} | ${r.errors.filter((e) => !isQuota(e)).length}/${r.runs} |`).join('\n')}

${rows.map((r) => `## ${r.route}\n\n- Căn cứ sai: ${[...new Set(r.wrong)].slice(0, 10).join('; ') || 'không có'}\n- Lỗi trình bày: ${[...new Set(r.issues)].join('; ') || 'không có'}\n- Lỗi gọi: ${[...new Set(r.errors.map(publicReason))].slice(0, 3).join('; ') || 'không có'}`).join('\n\n')}
`;
writeFileSync(`${args.out}/report.md`, report);
writeFileSync(`${args.out}/results.json`, JSON.stringify(rows, null, 2));
// Xáo tên model để người đọc chấm văn phong mà không biết bài của ai.
const blind = [...rows].sort(() => Math.random() - 0.5);
writeFileSync(`${args.out}/blind-review.md`, blind.map((r, i) => `# Model ${String.fromCharCode(65 + i)}\n\n${r.samples.join('\n\n')}`).join('\n\n---\n\n'));
writeFileSync(`${args.out}/blind-key.json`, JSON.stringify(Object.fromEntries(blind.map((r, i) => [String.fromCharCode(65 + i), r.route])), null, 2));
console.log(report);
