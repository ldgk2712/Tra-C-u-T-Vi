import { ArrowLeft, RotateCw, Square } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useProfiles } from '../../contexts/ProfilesContext';
import { useToast } from '../../contexts/ToastContext';
import { currentDaiVan, tamPhuongTuChinh, tieuHanPalace } from '../../core/analysis';
import { citationsIn } from '../../core/citations';
import { readingKey, type ReadingRequest, type ResolvedReading } from '../../core/readings';
import type { Chart, Palace } from '../../core/types';
import { Link } from '../../lib/router';
import { readingJob, streamReading, type ReadingJob } from '../../services/ai';
import { pendingJob, setPendingJob } from '../../services/pendingJobs';
import { toBirth, type Profile } from '../../services/profiles';
import { Notice } from '../ui/States';
import { Prose } from './Prose';

interface Props {
  profile: Profile;
  chart: Chart;
  request: ReadingRequest;
  reading: ResolvedReading;
  back: { href: string; label: string } | null;
  palaceHref: (id: string) => string;
  intro?: string;
}

const POLL_MS = 15_000;

/** Khách không cần biết bài do ứng dụng nào viết, chỉ cần biết đang ở bước nào. */
function waitingText(job: ReadingJob | null): string {
  if (job?.status === 'processing') return 'Bài luận của bạn đang được viết.';
  if (job?.status === 'review') return 'Bài đã viết xong và đang được kiểm tra lần cuối.';
  if (job?.status === 'queued' && job.ahead > 0) return `Đang chờ tới lượt, còn ${job.ahead} yêu cầu phía trước.`;
  return 'Yêu cầu đã vào hàng đợi.';
}

/** Các cung chính mà bài luận này dựa vào, để người đọc xem trước dữ kiện. */
function basisPalaces(chart: Chart, request: ReadingRequest): Palace[] {
  const id = request.kind === 'palace' ? request.topic : 'Mệnh';
  const palaces = tamPhuongTuChinh(chart, chart.palaces.findIndex((p) => p.id === id || p.name === id));
  const van = currentDaiVan(chart)?.palace;
  return [...new Set([...palaces, ...(van ? [van] : []), tieuHanPalace(chart)])];
}

export function ReadingArticle({ profile, chart, request, reading, back, palaceHref, intro }: Props) {
  const { token } = useAuth();
  const { saveReading } = useProfiles();
  const toast = useToast();
  const key = readingKey(request, chart.info.viewYear);
  const saved = profile.readings[key];
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abort = useRef<AbortController | null>(null);
  const running = draft !== null;
  const [waiting, setWaiting] = useState(() => pendingJob(profile.id, key));
  const [job, setJob] = useState<ReadingJob | null>(null);

  useEffect(() => () => abort.current?.abort(), []);

  const finish = async ({ text, model }: { text: string; model: string }) => {
    await saveReading(profile.id, key, { text, model, at: new Date().toISOString() }).catch((e) => {
      console.error('Không lưu được bài luận', e);
      toast('Bài luận đã tạo nhưng chưa lưu được vào hồ sơ. Bạn vẫn đọc được trong lần này.', 'error');
    });
  };
  const wait = (id: string | null) => { setPendingJob(profile.id, key, id); setWaiting(id); };
  const latest = useRef({ finish, wait });
  latest.current = { finish, wait };

  // Chờ bài từ hàng đợi. Mã yêu cầu nằm trong trình duyệt, nên đóng trang rồi mở lại vẫn nhận được bài.
  useEffect(() => {
    if (!waiting) { setJob(null); return; }
    const controller = new AbortController();
    let timer = 0;
    const poll = async () => {
      try {
        const next = document.hidden ? undefined : await readingJob(waiting, controller.signal);
        if (controller.signal.aborted) return;
        if (next === null || next?.status === 'failed') {
          setError(next?.note || 'Yêu cầu này không còn trong hàng đợi. Hãy tạo lại.');
          latest.current.wait(null);
          return;
        }
        if (next?.status === 'done') {
          await latest.current.finish({ text: next.text!, model: next.model ?? '' });
          latest.current.wait(null);
          return;
        }
        if (next) setJob(next);
      } catch { /* Mất mạng tạm thời thì lần sau hỏi lại. */ }
      if (!controller.signal.aborted) timer = window.setTimeout(poll, POLL_MS);
    };
    const wake = () => { if (!document.hidden) { clearTimeout(timer); void poll(); } };
    document.addEventListener('visibilitychange', wake);
    void poll();
    return () => { controller.abort(); clearTimeout(timer); document.removeEventListener('visibilitychange', wake); };
  }, [waiting]);

  const start = async () => {
    const controller = new AbortController();
    abort.current = controller;
    setError(null);
    setDraft('');
    try {
      const result = await streamReading(toBirth(profile, chart.info.viewYear), request, Boolean(saved), token, setDraft, controller.signal);
      if (!('job' in result)) await finish(result);
      else if (result.job.status === 'done') await finish({ text: result.job.text!, model: result.job.model ?? '' });
      else wait(result.job.id);
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'Chưa tạo được bài luận.');
    } finally {
      if (abort.current === controller) setDraft(null);
    }
  };

  const text = running ? draft : saved?.text;
  const citations = text ? citationsIn(chart, text) : [];
  const wrong = citations.filter((c) => c.branch === null).length;
  const headings = !running && text ? [...text.matchAll(/^##? (.+)$/gm)].map((m) => m[1]) : [];
  const article = useRef<HTMLDivElement>(null);

  return (
    <div className="pt-8">
      {back && <Link href={back.href} className="mb-3 inline-flex min-h-11 items-center gap-2 text-sm text-ink-2 hover:text-ink"><ArrowLeft size={16} aria-hidden />{back.label}</Link>}
      <h2 className="max-w-3xl text-[clamp(1.75rem,4.5vw,2.5rem)] leading-tight">{reading.title}</h2>
      {intro && !text && !running && <p className="mt-2 text-ink-2">{intro}</p>}

      <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,42rem)_minmax(14rem,1fr)] lg:gap-16">
        <div>
          {error && <div className="mb-6"><Notice tone="error" title="Chưa tạo được bài luận">{error}</Notice></div>}

          {waiting && !running && (
            <div role="status" className="mb-6 border-y border-line py-6">
              <p className="flex items-center gap-3 font-medium"><span className="animate-blink size-2 shrink-0 rotate-45 bg-seal" aria-hidden />{waitingText(job)}</p>
              <p className="mt-2 max-w-prose leading-relaxed text-ink-2">Bài có thể cần từ vài phút đến vài giờ. Bạn cứ xem lá số hoặc đóng trang; khi mở lại trang này trên cùng trình duyệt, bài sẽ hiện ra và được lưu vào hồ sơ.</p>
              <button type="button" className="btn btn-line mt-4" onClick={() => wait(null)}>Không chờ nữa</button>
            </div>
          )}

          {!text && !running && !waiting && (
            <div className="border-y border-line py-7">
              {request.kind === 'self' && (
                <ul className="mb-5 list-disc space-y-1 pl-5 text-ink-2">{reading.questions.map((q) => <li key={q}>{q}</li>)}</ul>
              )}
              <p className="max-w-prose leading-relaxed text-ink-2">AI sẽ viết bài dựa trên 12 cung, Đại Vận và sao lưu năm {chart.info.viewYear} của lá số này. AI chỉ nhận dữ kiện lá số, không nhận tên hay ngày sinh.</p>
              <button type="button" className="btn btn-seal mt-5" onClick={start}>{error ? 'Thử lại' : 'Tạo bài luận'}</button>
            </div>
          )}

          {running && draft === '' && (
            <p role="status" className="flex items-center gap-3 border-y border-line py-7 text-ink-2"><span className="animate-blink size-2 rotate-45 bg-seal" aria-hidden />Đang đối chiếu các cung…</p>
          )}

          {text && (
            <>
              <p className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line pb-3 text-sm text-ink-2">
                <strong className="font-semibold text-seal">Diễn giải của AI</strong>
                <span>Tham khảo theo tín ngưỡng Tử Vi, không phải dự đoán chắc chắn.</span>
              </p>
              {saved?.legacy && !running && <div className="mb-5"><Notice title="Bài luận từ phiên bản cũ">Bài này được tạo khi dữ liệu Tiểu Hạn và một số sao lưu gửi cho AI còn thiếu chính xác. Nên tạo lại.</Notice></div>}
              <div ref={article} aria-busy={running}><Prose chart={chart} text={text} palaceHref={palaceHref} /></div>
              <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-5">
                {running
                  ? <button type="button" className="btn btn-line" onClick={() => { abort.current?.abort(); setDraft(null); }}><Square size={14} aria-hidden />Dừng</button>
                  : !waiting && <button type="button" className="btn btn-line" onClick={start}><RotateCw size={16} aria-hidden />Tạo lại</button>}
                {!running && saved?.at && <span className="text-sm text-ink-3">Tạo ngày {new Date(saved.at).toLocaleDateString('vi-VN')}{saved.model && ` bằng ${saved.model}`}</span>}
              </div>
            </>
          )}
        </div>

        <aside className="space-y-8 text-sm lg:border-l lg:border-line lg:pl-8">
          {headings.length > 2 && (
            <nav aria-label="Mục lục" className="hidden lg:block">
              <h3 className="font-sans text-sm font-semibold tracking-normal">Trong bài này</h3>
              <ul className="mt-2">
                {headings.map((h, i) => (
                  <li key={h}><button type="button" className="py-1 text-left text-ink-2 hover:text-seal" onClick={() => article.current?.querySelectorAll('h2')[i]?.scrollIntoView({ behavior: 'smooth' })}>{h}</button></li>
                ))}
              </ul>
            </nav>
          )}
          {citations.length > 0 && (
            <section>
              <h3 className="font-sans text-sm font-semibold tracking-normal">Kiểm tra căn cứ</h3>
              <p className="mt-2 leading-relaxed text-ink-2">
                {citations.length - wrong} trên {citations.length} căn cứ khớp với lá số.
                {wrong > 0 && <span className="text-seal"> {wrong} căn cứ không khớp đã bị gạch trong bài; bạn nên bỏ qua hoặc tạo lại.</span>}
              </p>
            </section>
          )}
          <section>
            <h3 className="font-sans text-sm font-semibold tracking-normal">Dữ kiện chính của lá số</h3>
            <dl className="mt-2 divide-y divide-line">
              {basisPalaces(chart, request).map((p) => (
                <div key={p.id} className="py-2">
                  <dt className="font-medium">{p.name}{currentDaiVan(chart)?.palace === p && <span className="font-normal text-ink-3"> · Đại Vận</span>}{tieuHanPalace(chart) === p && <span className="font-normal text-ink-3"> · Tiểu Hạn {chart.info.viewYear}</span>}</dt>
                  <dd className="text-ink-2">{p.mainStars.map((s) => s.name).join(', ') || 'Vô Chính Diệu'}</dd>
                </div>
              ))}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
