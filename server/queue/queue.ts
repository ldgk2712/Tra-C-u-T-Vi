import { generateChart } from '../../src/core/chart';
import { resolveReading, type ReadingKind, type ReadingRequest } from '../../src/core/readings';
import type { BirthInput, Chart } from '../../src/core/types';
import type { Ai } from '../ai/gateway';
import { readingProblem } from '../ai/quality';
import { AiError } from '../ai/types';
import { anonymize } from '../anonymize';
import type { Documents, Fields, Stored } from '../firestore';
import { readingPrompt, type AiPrompt } from '../prompts';
import { cacheKey, type ReadingCache } from '../readingCache';
import { CLIENTS, clientOrder, parseSettings, type ClientId, type Settings } from './clients';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** Client nhận việc rồi bỏ dở quá lâu thì người khác được nhận lại. */
const LEASE_MS = 20 * MINUTE;
const API_RETRY_MS = 5 * MINUTE;
const API_TIMEOUT_MS = 170_000;
const MAX_OPEN = 100;
const MAX_TEXT = 40_000;
const KEEP_DAYS = 30;

export type JobStatus = 'queued' | 'processing' | 'review' | 'done' | 'failed';
const OPEN: JobStatus[] = ['queued', 'processing', 'review'];

/** Một yêu cầu luận giải. Mã là mã băm của prompt, nên hai người có cùng lá số dùng chung một yêu cầu. */
export interface Job extends Fields {
  id: string;
  status: JobStatus;
  title: string;
  kind: string;
  topic: string;
  /** Ngày giờ sinh chỉ giữ tới khi xong, để dựng lại prompt và đối chiếu căn cứ. */
  dob: string;
  hour: string;
  gender: string;
  viewYear: number;
  client: string;
  pinned: string;
  model: string;
  text: string;
  note: string;
  createdAt: number;
  queuedAt: number;
  claimedAt: number;
  updatedAt: number;
  apiAfter: number;
  expireAt: Date;
}

export interface JobView { id: string; status: JobStatus; ahead: number; client: string; text?: string; model?: string; note?: string }
export interface Assignment { id: string; title: string; prompt: string }

interface Options {
  jobs: Documents<Job>;
  settings: Documents;
  cache: ReadingCache;
  ai: Ai;
  now?: () => number;
  log?: (message: string) => void;
}

const birthOf = (job: Job): BirthInput => ({ name: '', dob: job.dob, hour: job.hour as BirthInput['hour'], gender: job.gender as BirthInput['gender'], viewYear: job.viewYear });

export function buildReading(birth: BirthInput, request: ReadingRequest): { chart: Chart; title: string; prompt: AiPrompt } | null {
  const chart = generateChart(birth);
  const reading = resolveReading(request, chart.info.viewYear, (id) => chart.palaces.find((p) => p.id === id)!.name);
  return reading && { chart, title: reading.title, prompt: anonymize(readingPrompt(chart, request.kind, reading)) };
}

/** Ứng dụng chat hay bọc cả bài trong khối mã. */
const clean = (text: string) => text.trim().replace(/^```(?:markdown|md)?\n([\s\S]*)\n```$/, '$1').trim();

export class ReadingQueue {
  private readonly now: () => number;
  private readonly log: (message: string) => void;
  private snapshot: { at: number; jobs: Promise<Stored<Job>[]> } | null = null;

  constructor(private readonly options: Options) {
    this.now = options.now ?? Date.now;
    this.log = options.log ?? console.warn;
  }

  async settings(): Promise<Settings> { return parseSettings((await this.options.settings.get('main'))?.data); }
  async saveSettings(value: Record<string, unknown>): Promise<Settings> {
    const settings = parseSettings(value);
    await this.options.settings.put('main', settings);
    return settings;
  }

  private async open(fresh = true) {
    // Trang của khách hỏi liên tục, nên dùng lại danh sách trong vài giây.
    if (fresh || !this.snapshot || this.now() - this.snapshot.at > 5000) {
      const jobs = this.options.jobs.where('status', OPEN, MAX_OPEN * 2).then((list) => list.sort((a, b) => a.data.queuedAt - b.data.queuedAt));
      this.snapshot = { at: this.now(), jobs };
      jobs.catch(() => { this.snapshot = null; });
    }
    return this.snapshot.jobs;
  }

  private async write(job: Stored<Job>, change: Partial<Job>): Promise<Job> {
    const data = { ...job.data, ...change, updatedAt: this.now() } as Job;
    if (!await this.options.jobs.put(data.id, data, job.version)) throw new AiError(409, 'Yêu cầu này vừa được cập nhật ở nơi khác. Hãy tải lại.');
    this.snapshot = null;
    return data;
  }

  private async find(id: string): Promise<Stored<Job>> {
    // Client AI chỉ cần chép mã ngắn; mã đầy đủ dài 64 ký tự dễ bị chép sai.
    const job = /^[0-9a-f]{64}$/.test(id) ? await this.options.jobs.get(id)
      : /^[0-9a-f]{8,}$/.test(id) ? (await this.open()).find((j) => j.data.id.startsWith(id)) : null;
    if (!job) throw new AiError(404, 'Không tìm thấy yêu cầu này.');
    return job;
  }

  private async findOpen(id: string) {
    const job = await this.find(id);
    if (!OPEN.includes(job.data.status)) throw new AiError(409, 'Yêu cầu này đã kết thúc.');
    return job;
  }

  private idle(job: Job) {
    return job.status === 'queued' || (job.status === 'processing' && this.now() - job.claimedAt > LEASE_MS);
  }

  /** Client mặc định được nhận trước; cứ sau mỗi khoảng chờ thì mở thêm cho client kế tiếp. */
  private canTake(job: Job, client: ClientId, settings: Settings) {
    const waited = Math.floor((this.now() - job.queuedAt) / (settings.escalateMinutes * MINUTE));
    return this.idle(job) && clientOrder(settings, job.pinned).slice(0, 1 + Math.max(0, waited)).includes(client);
  }

  async enqueue(birth: BirthInput, request: ReadingRequest, fresh: boolean): Promise<JobView> {
    const built = buildReading(birth, request);
    if (!built) throw new AiError(400, 'Chủ đề luận giải không hợp lệ.');
    const id = cacheKey(built.prompt);
    const old = await this.options.jobs.get(id);
    if (old && (OPEN.includes(old.data.status) || (old.data.status === 'done' && !fresh))) return this.view(old.data);
    if ((await this.open()).length >= MAX_OPEN) throw new AiError(503, 'Hàng đợi luận giải đang đầy. Vui lòng quay lại sau. Lá số của bạn vẫn dùng bình thường.');
    const at = this.now();
    const job: Job = {
      id, status: 'queued', title: built.title, kind: request.kind, topic: request.topic,
      dob: birth.dob, hour: birth.hour, gender: birth.gender, viewYear: birth.viewYear,
      client: '', pinned: '', model: '', text: '', note: '',
      createdAt: at, queuedAt: at, claimedAt: 0, updatedAt: at, apiAfter: 0, expireAt: new Date(at + KEEP_DAYS * DAY),
    };
    // Hai người bấm cùng lúc thì người sau dùng luôn yêu cầu của người trước.
    if (!await this.options.jobs.put(id, job, old?.version ?? null)) return this.view((await this.find(id)).data);
    this.snapshot = null;
    return this.view(job);
  }

  private async view(job: Job): Promise<JobView> {
    const base = { id: job.id, status: job.status, client: job.client ? CLIENTS[job.client as ClientId].name : '', ahead: 0 };
    if (job.status === 'done') return { ...base, text: job.text, model: job.model };
    if (job.status === 'failed') return { ...base, note: job.note };
    if (job.status === 'queued') base.ahead = (await this.open(false)).filter((j) => j.data.queuedAt < job.queuedAt && j.data.status !== 'review').length;
    return base;
  }

  /** Trang của khách gọi định kỳ. Không có tiến trình nền, nên đây cũng là lúc API dự phòng được kích hoạt. */
  async status(id: string): Promise<JobView> {
    const job = await this.options.jobs.get(id);
    if (!job) throw new AiError(404, 'Không tìm thấy yêu cầu luận giải này. Hãy tạo lại.');
    if (this.idle(job.data) && this.options.ai.configured && this.now() >= job.data.apiAfter && this.canTake(job.data, 'api', await this.settings())) {
      return this.view(await this.runApi(job));
    }
    return this.view(job.data);
  }

  private async runApi(job: Stored<Job>): Promise<Job> {
    let claimed: Job;
    try { claimed = await this.write(job, { status: 'processing', client: 'api', claimedAt: this.now() }); } catch { return (await this.find(job.data.id)).data; }
    try {
      const { chart, prompt } = buildReading(birthOf(claimed), { kind: claimed.kind as ReadingKind, topic: claimed.topic })!;
      let text = '';
      let model = '';
      for await (const event of this.options.ai.stream(prompt, { task: 'reading', signal: AbortSignal.timeout(API_TIMEOUT_MS), check: (t) => readingProblem(chart, t) })) {
        if ('model' in event) model = event.model;
        else text = 'reset' in event ? '' : text + event.t;
      }
      return await this.submit(claimed.id, 'api', text, model);
    } catch (error) {
      this.log(`[queue] API dự phòng: ${(error as Error).message}`);
      const current = await this.find(claimed.id);
      if (current.data.status !== 'processing' || current.data.client !== 'api') return current.data;
      return this.write(current, { status: 'queued', client: '', claimedAt: 0, apiAfter: this.now() + API_RETRY_MS });
    }
  }

  private assignment(job: Job): Assignment {
    const { prompt } = buildReading(birthOf(job), { kind: job.kind as ReadingKind, topic: job.topic })!;
    return { id: job.id, title: job.title, prompt: `${prompt.system}\n\n===== YÊU CẦU =====\n${prompt.messages[0].text}` };
  }

  /** Yêu cầu kế tiếp dành cho một client. Gọi lại khi chưa nộp thì nhận đúng yêu cầu cũ. */
  async next(client: ClientId): Promise<Assignment | null> {
    const settings = await this.settings();
    const jobs = await this.open();
    const mine = jobs.find((j) => j.data.status === 'processing' && j.data.client === client);
    if (mine) return this.assignment(mine.data);
    for (const job of jobs) {
      if (!this.canTake(job.data, client, settings)) continue;
      try { return this.assignment(await this.write(job, { status: 'processing', client, claimedAt: this.now() })); } catch (error) {
        if (!(error instanceof AiError)) throw error;
      }
    }
    return null;
  }

  /** Chủ trang tự lấy một yêu cầu cho một client, không cần chờ tới lượt. */
  async claim(id: string, client: ClientId): Promise<Assignment> {
    const job = await this.findOpen(id);
    return this.assignment(await this.write(job, { status: 'processing', client, claimedAt: this.now() }));
  }

  /** Nhận bài. Bài hỏng bị trả lại; bài đáng ngờ chờ duyệt; bài đạt thì giao cho khách ngay. */
  async submit(id: string, client: ClientId, raw: string, model = CLIENTS[client].name as string): Promise<Job> {
    const job = await this.findOpen(id);
    const text = clean(raw);
    if (text.length > MAX_TEXT) throw new AiError(422, 'Bài quá dài.');
    const chart = generateChart(birthOf(job.data));
    const problem = readingProblem(chart, text);
    if (problem?.severity === 'hard') throw new AiError(422, `Bài chưa dùng được: ${problem.reason}.`);
    if (problem || (await this.settings()).reviewAll) {
      return this.write(job, { status: 'review', client, model, text, note: problem?.reason ?? '' });
    }
    return this.finish(job, { client, model, text }, true);
  }

  private async finish(job: Stored<Job>, change: Partial<Job>, share: boolean): Promise<Job> {
    const done = await this.write(job, { ...change, status: 'done', note: '', dob: '', hour: '', gender: '' });
    if (share) await this.options.cache.set(done.id, { text: done.text, model: done.model });
    return done;
  }

  async approve(id: string, edited?: string): Promise<Job> {
    const job = await this.findOpen(id);
    if (job.data.status !== 'review') throw new AiError(409, 'Yêu cầu này chưa có bài để duyệt.');
    const text = clean(edited ?? job.data.text);
    const problem = readingProblem(generateChart(birthOf(job.data)), text);
    if (problem?.severity === 'hard') throw new AiError(422, `Bài chưa dùng được: ${problem.reason}.`);
    // Căn cứ còn sai thì vẫn giao theo quyết định của người duyệt, nhưng không đưa vào kho dùng chung.
    return this.finish(job, { text }, !problem);
  }

  /** Trả về hàng đợi, có thể chỉ định client khác. */
  async requeue(id: string, client: ClientId | ''): Promise<Job> {
    return this.write(await this.findOpen(id), { status: 'queued', client: '', pinned: client, text: '', model: '', note: '', claimedAt: 0, queuedAt: this.now() });
  }

  async cancel(id: string): Promise<Job> {
    return this.write(await this.findOpen(id), { status: 'failed', note: 'Yêu cầu luận giải này đã bị hủy.', text: '', dob: '', hour: '', gender: '' });
  }

  /** Danh sách cho trang quản lý. Không kèm ngày giờ sinh. */
  async list() {
    const [open, latest] = await Promise.all([this.open(), this.options.jobs.latest('updatedAt', 20)]);
    const show = ({ data: j }: Stored<Job>) => ({
      id: j.id, title: j.title, viewYear: j.viewYear, note: j.note, model: j.model,
      status: j.status === 'processing' && this.idle(j) ? 'queued' as const : j.status,
      client: j.client, pinned: j.pinned, createdAt: j.createdAt, updatedAt: j.updatedAt,
      ...(j.status === 'review' && { text: j.text }),
    });
    return { open: open.map(show), recent: latest.filter((j) => !OPEN.includes(j.data.status)).map(show) };
  }
}
