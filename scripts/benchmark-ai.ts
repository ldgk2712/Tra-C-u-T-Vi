/**
 * So sánh các model miễn phí trên lá số thật do bộ máy an sao dựng.
 *   npm run benchmark:ai -- [--routes a,b] [--repeats 2] [--judges a,b] [--out benchmark-results]
 * Dùng cùng prompt, cùng bộ lọc miễn phí và cùng khóa API với máy chủ.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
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
const { values: args } = parseArgs({ options: { routes: { type: 'string' }, repeats: { type: 'string', default: '2' }, judges: { type: 'string' }, out: { type: 'string', default: 'benchmark-results' } } });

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

/** Gọi đúng một tuyến; hết lượt theo phút thì chờ rồi thử lại, tối đa ba lần. */
async function run(route: Route, prompt: AiPrompt): Promise<Sample> {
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
      if (attempt === 3 || !/quota|unavailable|timeout/.test(reason)) throw new Error(reason || (error as Error).message);
      const wait = Math.min(90, Number(/nghỉ (\d+)s/.exec(reason)?.[1] ?? 60) + 2);
      quiet(`  chờ ${wait}s: ${reason}`);
      await sleep(wait * 1000);
    }
  }
}

const JUDGE = `Bạn là biên tập viên tiếng Việt khó tính. Chấm bài luận Tử Vi dưới đây về văn phong, không chấm Tử Vi đúng hay sai.
Mỗi tiêu chí từ 1 đến 5, 3 là đọc được nhưng tầm thường:
tu_nhien (câu tự nhiên như người Việt viết, không dịch máy), ro_rang (dễ hiểu với người mới), cu_the (có nội dung riêng, không sáo rỗng), giong_dieu (điềm đạm, không dọa, không hứa).
Chỉ trả lời một dòng JSON: {"tu_nhien":n,"ro_rang":n,"cu_the":n,"giong_dieu":n}`;

async function judge(judges: Route[], author: Route, text: string): Promise<number | null> {
  const scores: number[] = [];
  // Không model nào tự chấm bài của mình.
  for (const route of judges.filter((j) => j.model !== author.model)) {
    try {
      const { text: reply } = await run(route, { system: JUDGE, messages: [{ role: 'user', text: text.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '($1, cung $2)') }] });
      const marks = Object.values(JSON.parse(/\{[^}]*\}/.exec(reply)![0])).map(Number);
      if (marks.length === 4 && marks.every((m) => m >= 1 && m <= 5)) scores.push(((marks.reduce((a, b) => a + b, 0) / 4 - 1) / 4) * 100);
    } catch (error) { quiet(`  giám khảo ${routeId(route)} lỗi: ${(error as Error).message}`); }
  }
  return scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const show = (n: number | null, digits = 0) => (n === null ? 'chưa có' : n.toFixed(digits));

async function bench(route: Route, judges: Route[], repeats: number) {
  const result = { route: routeId(route), runs: 0, errors: [] as string[], grounding: [] as number[], accuracy: [] as number[], compliance: [] as number[], vietnamese: [] as number[], consistency: [] as number[], speed: [] as number[], firstMs: [] as number[], totalMs: [] as number[], wrong: [] as string[], issues: [] as string[], samples: [] as string[] };
  for (const birth of BIRTHS) {
    const chart: Chart = generateChart(birth);
    for (const task of TASKS) {
      const reading = resolveReading({ kind: task.kind, topic: task.topic }, birth.viewYear, () => '')!;
      const texts: string[] = [];
      for (let i = 0; i < repeats; i++) {
        result.runs++;
        try {
          const sample = await run(route, anonymize(readingPrompt(chart, task.kind, reading)));
          const g = grounding(chart, sample.text, task.citations);
          const c = compliance(sample.text, task.headings, task.words);
          const v = judges.length ? await judge(judges, route, sample.text) : null;
          texts.push(sample.text);
          result.grounding.push(g.score); result.accuracy.push(g.accuracy * 100); result.wrong.push(...g.wrong);
          result.compliance.push(c.score); result.issues.push(...c.issues);
          result.speed.push(speed(sample)); result.firstMs.push(sample.firstMs); result.totalMs.push(sample.totalMs);
          if (v !== null) result.vietnamese.push(v);
          result.samples.push(`### ${birth.dob} · ${reading.title} · lần ${i + 1}\n\n${sample.text}`);
          quiet(`${result.route} ${birth.dob} ${task.kind} #${i + 1}: khớp ${show(g.accuracy * 100)}%, ${(sample.totalMs / 1000).toFixed(1)}s`);
        } catch (error) {
          result.errors.push((error as Error).message);
          quiet(`${result.route} ${birth.dob} ${task.kind} #${i + 1}: LỖI ${(error as Error).message}`);
          // Hết lượt trong ngày hoặc khóa sai thì thử tiếp cũng vô ích.
          if (result.errors.length >= 3 && !result.samples.length) return result;
        }
      }
      const same = consistency(chart, texts);
      if (same !== null) result.consistency.push(same);
    }
  }
  return result;
}

const routes = routesFrom(args.routes);
const judges = args.judges ? routesFrom(args.judges) : [];
if (!routes.length) { quiet('Chưa có model nào để đo. Đặt khóa API và AI_FREE_ACCOUNTS trong .env.local, xem docs/AI-GATEWAY.md.'); process.exit(1); }

// Mỗi nhà cung cấp chạy tuần tự để không tự làm hết hạn mức phút; các nhà cung cấp khác nhau chạy song song.
const groups = [...new Set(routes.map((r) => r.provider.id))].map((id) => routes.filter((r) => r.provider.id === id));
const results = (await Promise.all(groups.map(async (group) => {
  const done = [];
  for (const route of group) done.push(await bench(route, judges, Math.max(1, Number(args.repeats) || 2)));
  return done;
}))).flat();

const rows = results.map((r) => {
  const s = { vietnamese: mean(r.vietnamese), grounding: mean(r.grounding), consistency: mean(r.consistency), speed: mean(r.speed) };
  return { ...r, mean: s, total: s.grounding === null || s.speed === null ? null : total({ ...s, grounding: s.grounding, speed: s.speed }) };
}).sort((a, b) => (b.total ?? b.mean.grounding ?? -1) - (a.total ?? a.mean.grounding ?? -1));

const report = `# Benchmark model miễn phí · ${new Date().toISOString().slice(0, 10)}

${BIRTHS.length} lá số × ${TASKS.length} loại bài × ${args.repeats} lần. Giám khảo văn phong: ${judges.map(routeId).join(', ') || 'chưa có'}.
Tổng = tiếng Việt ${WEIGHTS.vietnamese}% + khớp dữ liệu ${WEIGHTS.grounding}% + nhất quán ${WEIGHTS.consistency}% + tốc độ ${WEIGHTS.speed}%.

| Model | Tổng | Tiếng Việt | Khớp dữ liệu | Nhất quán | Tốc độ | Đúng yêu cầu | Chữ đầu | Cả bài | Lỗi |
|---|---|---|---|---|---|---|---|---|---|
${rows.map((r) => `| ${r.route} | ${show(r.total)} | ${show(r.mean.vietnamese)} | ${show(r.mean.grounding)} | ${show(r.mean.consistency)} | ${show(r.mean.speed)} | ${show(mean(r.compliance))} | ${show(mean(r.firstMs.map((m) => m / 1000)), 1)}s | ${show(mean(r.totalMs.map((m) => m / 1000)), 1)}s | ${r.errors.length}/${r.runs} |`).join('\n')}

${rows.map((r) => `## ${r.route}\n\n- Căn cứ sai: ${[...new Set(r.wrong)].slice(0, 10).join('; ') || 'không có'}\n- Lỗi trình bày: ${[...new Set(r.issues)].join('; ') || 'không có'}\n- Lỗi gọi: ${[...new Set(r.errors)].slice(0, 3).join('; ') || 'không có'}`).join('\n\n')}
`;
mkdirSync(args.out!, { recursive: true });
writeFileSync(`${args.out}/report.md`, report);
writeFileSync(`${args.out}/results.json`, JSON.stringify(rows, null, 2));
// Xáo tên model để người đọc chấm văn phong mà không biết bài của ai.
const blind = [...rows].sort(() => Math.random() - 0.5);
writeFileSync(`${args.out}/blind-review.md`, blind.map((r, i) => `# Model ${String.fromCharCode(65 + i)}\n\n${r.samples.join('\n\n')}`).join('\n\n---\n\n'));
writeFileSync(`${args.out}/blind-key.json`, JSON.stringify(Object.fromEntries(blind.map((r, i) => [String.fromCharCode(65 + i), r.route])), null, 2));
console.log(report);
