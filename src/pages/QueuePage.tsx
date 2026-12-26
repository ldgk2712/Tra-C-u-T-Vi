import { Copy, ExternalLink, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Dialog } from '../components/ui/Dialog';
import { Loading, Notice } from '../components/ui/States';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { useTitle } from '../lib/useTitle';
import { APPS, APP_IDS, OperatorError, operator, type AppId, type QueueJob, type QueueSettings, type QueueState } from '../services/operator';

const REFRESH_MS = 20_000;
const STATUS: Record<QueueJob['status'], string> = { queued: 'Đang chờ', processing: 'Đang viết', review: 'Chờ duyệt', done: 'Đã gửi khách', failed: 'Đã hủy' };
const COMMAND = 'Dùng AstroTuVi: lần lượt lấy từng yêu cầu bằng next_request, viết bài đúng hướng dẫn rồi nộp bằng submit_reading, cho tới khi hết hàng đợi.';

const clientName = (id: string) => (id === 'api' ? 'API miễn phí' : APPS[id as AppId]?.name ?? '');

function ago(ms: number): string {
  const minutes = Math.max(0, Math.round((Date.now() - ms) / 60_000));
  if (minutes < 1) return 'vừa xong';
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.round(minutes / 60);
  return hours < 48 ? `${hours} giờ trước` : `${Math.round(hours / 24)} ngày trước`;
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-12 border-t border-ink pt-5">
    <h2 className="text-2xl">{title}</h2>
    <div className="mt-4">{children}</div>
  </section>
);

function AppSelect({ id, label, value, onChange }: { id: string; label: string; value: AppId; onChange: (id: AppId) => void }) {
  return (
    <div>
      <label className="field-label" htmlFor={id}>{label}</label>
      <select id={id} className="field" value={value} onChange={(e) => onChange(e.target.value as AppId)}>
        {APP_IDS.map((app) => <option key={app} value={app}>{APPS[app].name}</option>)}
      </select>
    </div>
  );
}

export default function QueuePage() {
  useTitle('Quản lý luận giải');
  const { user, loading, signIn, token } = useAuth();
  const toast = useToast();
  const [state, setState] = useState<QueueState | null>(null);
  const [error, setError] = useState<OperatorError | null>(null);
  const [writing, setWriting] = useState<QueueJob | null>(null);
  const [reviewing, setReviewing] = useState<QueueJob | null>(null);

  const load = useCallback(async () => {
    try {
      setState(await operator<QueueState>(await token()));
      setError(null);
    } catch (e) {
      setError(e instanceof OperatorError ? e : new OperatorError(0, 'Không kết nối được máy chủ.'));
    }
  }, [token]);

  useEffect(() => {
    if (!user) { setState(null); setError(null); return; }
    void load();
    const timer = setInterval(() => { if (!document.hidden) void load(); }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [user, load]);

  const fail = (e: unknown) => toast(e instanceof Error ? e.message : 'Chưa thực hiện được. Vui lòng thử lại.', 'error');
  const copy = async (text: string, done: string) => {
    try { await navigator.clipboard.writeText(text); toast(done); } catch { toast('Trình duyệt không cho sao chép tự động. Hãy chọn và sao chép bằng tay.', 'error'); }
  };
  const act = async <T,>(job: QueueJob, action: string, body: object = {}): Promise<T> => {
    const result = await operator<T>(await token(), `/jobs/${job.id}/${action}`, { method: 'POST', body });
    void load();
    return result;
  };

  if (loading) return <Loading label="Đang kiểm tra đăng nhập" />;
  if (!user) {
    return (
      <div className="shell py-16">
        <h1 className="text-[clamp(2rem,6vw,3rem)] leading-tight">Quản lý luận giải</h1>
        <p className="mt-4 text-ink-2">Trang này dành cho người quản lý AstroTuVi.</p>
        <button type="button" className="btn btn-seal mt-6" onClick={() => signIn().catch(fail)}>Đăng nhập bằng Google</button>
      </div>
    );
  }
  if (!state && !error) return <Loading label="Đang mở hàng đợi" />;
  if (!state) {
    const messages: Record<number, string> = { 404: 'Hàng đợi chưa được bật trên máy chủ. Cần đặt OPERATOR_EMAILS.' };
    return (
      <div className="shell py-16">
        <h1 className="mb-6 text-[clamp(2rem,6vw,3rem)] leading-tight">Quản lý luận giải</h1>
        <Notice tone="error" title="Chưa mở được trang quản lý">{messages[error!.status] ?? error!.message}</Notice>
        <button type="button" className="btn btn-line mt-5" onClick={load}>Thử lại</button>
      </div>
    );
  }

  const review = state.open.filter((j) => j.status === 'review');
  const todo = state.open.filter((j) => j.status !== 'review');

  return (
    <div className="shell pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(2rem,6vw,3rem)] leading-tight">Quản lý luận giải</h1>
          <p className="mt-2 text-ink-2">{todo.length} yêu cầu cần viết, {review.length} bài chờ duyệt.</p>
        </div>
        <button type="button" className="btn btn-line" onClick={load}><RefreshCw size={16} aria-hidden />Tải lại</button>
      </div>
      {error && <div className="mt-5"><Notice tone="error">{error.message} Danh sách bên dưới có thể đã cũ.</Notice></div>}

      {review.length > 0 && (
        <Section title="Chờ duyệt">
          <ul className="divide-y divide-line border-y border-line">
            {review.map((job) => (
              <li key={job.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <p className="font-medium">{job.title}</p>
                  <p className="text-sm text-ink-2">{job.model} viết, {ago(job.updatedAt)}{job.note && `. Lý do cần duyệt: ${job.note}`}</p>
                </div>
                <button type="button" className="btn btn-ink" onClick={() => setReviewing(job)}>Xem và duyệt</button>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Cần viết">
        {todo.length === 0 ? <p className="text-ink-2">Không có yêu cầu nào đang chờ.</p> : (
          <>
            {state.mcp && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 bg-wash px-4 py-3">
                <p className="max-w-prose text-sm text-ink-2">Đã kết nối ứng dụng ở mục bên dưới? Dán câu lệnh này vào ứng dụng để nó tự lấy, viết và nộp cả hàng đợi.</p>
                <button type="button" className="btn btn-ink" onClick={() => copy(COMMAND, 'Đã sao chép câu lệnh.')}><Copy size={16} aria-hidden />Sao chép câu lệnh</button>
              </div>
            )}
            <ul className="divide-y divide-line border-y border-line">
              {todo.map((job) => (
                <li key={job.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div>
                    <p className="font-medium">{job.title}</p>
                    <p className="text-sm text-ink-2">
                      {STATUS[job.status]}{job.status === 'processing' && ` bằng ${clientName(job.client)}`}, năm xem {job.viewYear}, gửi {ago(job.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn btn-line" onClick={() => { if (window.confirm(`Hủy yêu cầu "${job.title}"? Khách sẽ thấy thông báo và có thể tạo lại.`)) act(job, 'cancel').catch(fail); }}>Hủy</button>
                    <button type="button" className="btn btn-ink" onClick={() => setWriting(job)}>Viết thủ công</button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>

      <Section title="Cách phân việc"><SettingsForm key={JSON.stringify(state.settings)} value={state.settings} api={state.api} onSave={async (body) => {
        try {
          await operator(await token(), '/settings', { method: 'PUT', body });
          toast('Đã lưu cài đặt.');
          await load();
        } catch (e) { fail(e); }
      }} /></Section>

      <Section title="Kết nối ứng dụng AI">
        {state.mcp ? <Connections paths={state.mcp} copy={copy} /> : <Notice title="Chưa bật kết nối tự động">Đặt biến MCP_SECRET từ 32 ký tự trên máy chủ. Trong lúc đó bạn vẫn dùng được nút Viết thủ công.</Notice>}
      </Section>

      {state.recent.length > 0 && (
        <Section title="Gần đây">
          <ul className="divide-y divide-line border-y border-line text-sm">
            {state.recent.map((job) => (
              <li key={job.id} className="flex flex-wrap justify-between gap-x-4 py-3">
                <span>{job.title}</span>
                <span className="text-ink-2">{STATUS[job.status]}{job.model && `, ${job.model}`}, {ago(job.updatedAt)}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {writing && <WriteDialog job={writing} first={state.settings.primary} act={act} copy={copy} onClose={() => setWriting(null)} />}
      {reviewing && <ReviewDialog job={reviewing} act={act} onClose={() => setReviewing(null)} />}
    </div>
  );
}

function SettingsForm({ value, api, onSave }: { value: QueueSettings; api: boolean; onSave: (value: QueueSettings) => Promise<void> }) {
  const [form, setForm] = useState(value);
  const [busy, setBusy] = useState(false);
  const check = (name: 'reviewAll' | 'apiFallback', label: string, note: string, disabled = false) => (
    <label className={`flex items-start gap-3 ${disabled ? 'opacity-60' : ''}`}>
      <input type="checkbox" className="mt-1 size-5 accent-seal" checked={form[name]} disabled={disabled} onChange={(e) => setForm({ ...form, [name]: e.target.checked })} />
      <span><span className="font-medium">{label}</span><span className="block text-sm text-ink-2">{note}</span></span>
    </label>
  );
  return (
    <form className="max-w-2xl space-y-5" onSubmit={async (e) => { e.preventDefault(); setBusy(true); await onSave(form); setBusy(false); }}>
      <div className="grid gap-5 sm:grid-cols-2">
        <AppSelect id="primary" label="Ứng dụng mặc định" value={form.primary} onChange={(primary) => setForm({ ...form, primary })} />
        <div>
          <label className="field-label" htmlFor="escalate">Mở cho ứng dụng khác sau (phút)</label>
          <input id="escalate" className="field" type="number" min={1} max={1440} required value={form.escalateMinutes} onChange={(e) => setForm({ ...form, escalateMinutes: Number(e.target.value) })} />
        </div>
      </div>
      {check('reviewAll', 'Duyệt mọi bài trước khi gửi khách', 'Nếu tắt, chỉ bài có căn cứ đáng ngờ mới phải chờ duyệt.')}
      {check('apiFallback', 'Dùng API miễn phí khi không ứng dụng nào nhận', api ? 'Chạy sau khi cả ba ứng dụng đều quá giờ.' : 'Máy chủ chưa có khóa API miễn phí nào.', !api)}
      <button type="submit" className="btn btn-ink" disabled={busy}>Lưu cài đặt</button>
    </form>
  );
}

function Connections({ paths, copy }: { paths: Record<AppId, string>; copy: (text: string, done: string) => void }) {
  const steps: Record<AppId, string> = {
    claude: 'Mở Connectors, chọn Add custom connector, dán địa chỉ và chọn No sign-in nếu được hỏi.',
    chatgpt: 'Mở Plugins trên bản web, thêm custom MCP server, dán địa chỉ và chọn không đăng nhập. Cần gói có Developer mode.',
    gemini: 'Ứng dụng Gemini chỉ cho thêm kết nối riêng với tài khoản ở Mỹ, giao diện tiếng Anh. Ở Việt Nam, hãy dùng nút Viết thủ công.',
  };
  return (
    <>
      <p className="max-w-prose leading-relaxed text-ink-2">Mỗi địa chỉ chứa mã riêng. Ai có địa chỉ đều đọc được yêu cầu và nộp được bài, nên đừng chia sẻ.</p>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {APP_IDS.map((app) => (
          <li key={app} className="flex flex-wrap items-center justify-between gap-3 py-4">
            <div className="max-w-prose"><p className="font-medium">{APPS[app].name}</p><p className="text-sm text-ink-2">{steps[app]}</p></div>
            {APPS[app].connect && (
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn btn-line" onClick={() => copy(window.location.origin + paths[app], `Đã sao chép địa chỉ cho ${APPS[app].name}.`)}><Copy size={16} aria-hidden />Sao chép địa chỉ</button>
                <a className="btn btn-line" href={APPS[app].connect} target="_blank" rel="noreferrer">Mở cài đặt<ExternalLink size={16} aria-hidden /></a>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

type Act = <T>(job: QueueJob, action: string, body?: object) => Promise<T>;

/** Ba bước: lấy prompt, dán vào ứng dụng, dán bài trả lời về đây. */
function WriteDialog({ job, first, act, copy, onClose }: { job: QueueJob; first: AppId; act: Act; copy: (text: string, done: string) => Promise<void>; onClose: () => void }) {
  const toast = useToast();
  const [app, setApp] = useState<AppId>((job.pinned || first) as AppId);
  const [prompt, setPrompt] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try { await work(); } catch (e) { setError(e instanceof Error ? e.message : 'Chưa thực hiện được.'); } finally { setBusy(false); }
  };
  const take = () => run(async () => {
    const result = await act<{ prompt: string }>(job, 'claim', { client: app });
    setPrompt(result.prompt);
    await copy(result.prompt, 'Đã sao chép prompt.');
  });
  const send = () => run(async () => {
    const { status } = await act<{ status: string }>(job, 'submit', { client: app, text });
    toast(status === 'done' ? 'Đã gửi bài cho khách.' : 'Bài đang ở mục Chờ duyệt.');
    onClose();
  });
  return (
    <Dialog title={job.title} onClose={onClose}>
      <ol className="space-y-6">
        <li>
          <AppSelect id="write-app" label="1. Chọn ứng dụng" value={app} onChange={setApp} />
        </li>
        <li>
          <p className="field-label">2. Sao chép prompt rồi dán vào {APPS[app].name}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn btn-ink" disabled={busy} onClick={take}><Copy size={16} aria-hidden />Sao chép prompt</button>
            <a className="btn btn-line" href={APPS[app].open} target="_blank" rel="noreferrer">Mở {APPS[app].name}<ExternalLink size={16} aria-hidden /></a>
          </div>
          {prompt && <textarea className="field mt-3 h-24 text-xs" readOnly value={prompt} aria-label="Prompt" onFocus={(e) => e.target.select()} />}
        </li>
        <li>
          <label className="field-label" htmlFor="answer">3. Dán bài trả lời</label>
          <textarea id="answer" className="field h-48" value={text} onChange={(e) => setText(e.target.value)} />
          {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
          <button type="button" className="btn btn-seal mt-3" disabled={busy || !text.trim()} onClick={send}>Nộp bài</button>
        </li>
      </ol>
    </Dialog>
  );
}

function ReviewDialog({ job, act, onClose }: { job: QueueJob; act: Act; onClose: () => void }) {
  const toast = useToast();
  const [text, setText] = useState(job.text ?? '');
  const [app, setApp] = useState<AppId>((APP_IDS.find((id) => id !== job.client) ?? 'claude'));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const run = async (action: string, body: object, done: string) => {
    setBusy(true);
    setError('');
    try { await act(job, action, body); toast(done); onClose(); } catch (e) { if (alive.current) setError(e instanceof Error ? e.message : 'Chưa thực hiện được.'); } finally { if (alive.current) setBusy(false); }
  };
  return (
    <Dialog title={`Duyệt: ${job.title}`} onClose={onClose}>
      {job.note && <div className="mb-4"><Notice title="Vì sao cần duyệt">{job.note}. Căn cứ sai sẽ bị gạch trong bài khách đọc; bạn có thể sửa trước khi gửi.</Notice></div>}
      <label className="field-label" htmlFor="review-text">Bài viết</label>
      <textarea id="review-text" className="field h-80" value={text} onChange={(e) => setText(e.target.value)} />
      {error && <div className="mt-3"><Notice tone="error">{error}</Notice></div>}
      <button type="button" className="btn btn-seal mt-4" disabled={busy || !text.trim()} onClick={() => run('approve', { text }, 'Đã gửi bài cho khách.')}>Duyệt và gửi khách</button>
      <div className="mt-6 flex flex-wrap items-end gap-3 border-t border-line pt-5">
        <div className="min-w-40 flex-1"><AppSelect id="again-app" label="Hoặc bỏ bài này, viết lại bằng" value={app} onChange={setApp} /></div>
        <button type="button" className="btn btn-line" disabled={busy} onClick={() => run('requeue', { client: app }, 'Đã trả yêu cầu về hàng đợi.')}>Viết lại</button>
      </div>
    </Dialog>
  );
}
