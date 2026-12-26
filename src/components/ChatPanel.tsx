import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, X } from 'lucide-react';
import remarkGfm from 'remark-gfm';
import { createPortal } from 'react-dom';
import Markdown from 'react-markdown';
import { chatPayload, readableError } from '../lib/aiPayload';
import type { ChartData } from '../lib/chartView';
import { cn } from '../lib/utils';
import { chatWithAstrologer } from '../services/gemini';
import { Button } from './ui/Button';

const SUGGESTIONS = [
  'Tôi có số tự lập hay được người khác nâng đỡ?',
  'Đời tôi vất vả lúc trẻ rồi sướng về sau, hay ngược lại?',
  'Tôi nên sống ổn định hay càng dịch chuyển càng mở vận?',
  'Tôi dễ thành công nhờ chuyên môn, quan hệ hay thời điểm?',
  'Trong đời tôi, thứ gì là “điểm mù” lớn nhất?',
  'Tôi nên tránh nhất kiểu quyết định nào?',
  'Về hậu vận, tôi an nhàn hay vẫn phải lo toan?',
  'Nếu muốn đổi vận, tôi nên bắt đầu từ thói quen nào trước?',
];

type Message = { role: 'user' | 'model'; text: string };

const Bubble: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div data-msg className="ml-10 w-fit self-end rounded-lg bg-tim px-4 py-2.5 text-[0.9375rem] text-white [overflow-wrap:anywhere]">{children}</div>
);

interface ChatPanelProps {
  chart: ChartData;
  chartKey: string;
  open: boolean;
  onClose: () => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({ chart, chartKey, open, onClose }) => {
  const [history, setHistory] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<{ question: string; message: string } | null>(null);
  const [showAll, setShowAll] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const keyRef = useRef(chartKey);
  keyRef.current = chartKey;

  useEffect(() => { setHistory([]); setPending(null); setError(null); setDraft(''); }, [chartKey]);

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement as HTMLElement | null;
    // Trên màn hình cảm ứng, không bật bàn phím khi vừa mở.
    if (window.matchMedia('(pointer: fine)').matches && inputRef.current) inputRef.current.focus();
    else closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    // Trên mobile khung chat phủ kín màn hình, nên phần phía sau không được nhận focus.
    const root = document.getElementById('root');
    if (window.matchMedia('(max-width: 767px)').matches) root?.setAttribute('inert', '');
    return () => { root?.removeAttribute('inert'); document.removeEventListener('keydown', onKey); opener?.focus?.(); };
  }, [open, onClose]);

  useEffect(() => {
    const log = logRef.current;
    if (!log || !open) return;
    const last = [...log.querySelectorAll<HTMLElement>('[data-msg]')].pop();
    log.scrollTo({ top: pending || error ? log.scrollHeight : (last?.offsetTop ?? 0) - 16 });
  }, [history, pending, error, open]);

  const ask = async (question: string) => {
    const q = question.trim();
    if (!q || pending) return;
    const startedFor = chartKey;
    setDraft('');
    setError(null);
    setPending(q);
    try {
      const answer = await chatWithAstrologer(chatPayload(chart.palaces), history, q, chart.centralInfo);
      if (!answer) throw new Error('empty response');
      if (keyRef.current === startedFor) setHistory((prev) => [...prev, { role: 'user', text: q }, { role: 'model', text: answer }]);
    } catch (err) {
      console.error('Lỗi chat:', err);
      if (keyRef.current === startedFor) setError({ question: q, message: readableError(err) });
    } finally {
      if (keyRef.current === startedFor) setPending(null);
    }
  };

  if (!open) return null;
  const locked = chart.centralInfo.isMock;
  const empty = history.length === 0 && !pending && !error;
  const suggestions = showAll ? SUGGESTIONS : SUGGESTIONS.slice(0, 4);

  return createPortal(
    <div role="dialog" aria-label="Hỏi AI về lá số" className="truot-vao fixed inset-0 z-50 flex flex-col bg-mat md:inset-y-0 md:left-auto md:right-0 md:w-[27rem] md:border-l md:border-vien md:shadow-2xl">
      <div className="on-dem flex items-center gap-3 py-3 pl-5 pr-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-[1.375rem] font-bold leading-tight">Hỏi về lá số</h2>
          <p className="truncate text-sm text-dem-phu">{chart.centralInfo.name}, năm xem {chart.centralInfo.viewYear}</p>
        </div>
        <button ref={closeRef} type="button" onClick={onClose} aria-label="Đóng khung hỏi AI" className="grid size-11 place-items-center rounded-[4px] hover:bg-dem-nhat"><X size={22} strokeWidth={1.75} aria-hidden="true" /></button>
      </div>

      <div ref={logRef} className="relative flex flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-5" role="log" tabIndex={0} aria-label="Nội dung trò chuyện" aria-live="polite">
        {locked ? (
          <p>Lá số mẫu không hỏi AI được. Lập lá số của bạn ở trang chủ để đặt câu hỏi.</p>
        ) : empty ? (
          <>
            <p className="text-muc-phu">AI đã có đủ 12 cung và các sao trên lá số này. Hỏi điều bạn đang băn khoăn, hoặc bắt đầu với một câu dưới đây.</p>
            <ul className="border-b border-ke">
              {suggestions.map((q) => (
                <li key={q} className="border-t border-ke"><button type="button" onClick={() => void ask(q)} className="min-h-12 w-full py-2.5 text-left text-[0.9375rem] leading-snug hover:text-tim">{q}</button></li>
              ))}
            </ul>
            {!showAll && <Button variant="text" className="-ml-2 self-start" onClick={() => setShowAll(true)}>Thêm câu hỏi gợi ý</Button>}
          </>
        ) : (
          <>
            {history.map((m, i) => (m.role === 'user'
              ? <Bubble key={i}>{m.text}</Bubble>
              : <div key={i} className="bai-doc gon"><Markdown remarkPlugins={[remarkGfm]}>{m.text}</Markdown></div>))}
            {pending && <><Bubble>{pending}</Bubble><p role="status" className="text-sm text-muc-phu">AI đang đọc lá số và trả lời…</p></>}
            {error && (
              <>
                <Bubble>{error.question}</Bubble>
                <div role="alert" className="border border-loi p-4 text-sm">
                  <p><strong className="font-semibold text-loi">Chưa trả lời được.</strong> {error.message}</p>
                  <Button variant="secondary" className="mt-3" onClick={() => void ask(error.question)}>Hỏi lại</Button>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {!locked && (
        <form onSubmit={(e) => { e.preventDefault(); void ask(draft); }} className="border-t border-ke p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef} rows={1} value={draft} aria-label="Câu hỏi của bạn" placeholder="Nhập câu hỏi…"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void ask(draft); } }}
              className="field-sizing-content max-h-36 min-h-11 flex-1 resize-none rounded-[4px] border border-vien bg-white px-3 py-2.5 text-base leading-snug"
            />
            <button type="submit" disabled={!!pending || !draft.trim()} aria-label="Gửi câu hỏi" className={cn('grid size-11 shrink-0 place-items-center rounded-[4px] bg-tim text-white hover:bg-tim-dam disabled:cursor-not-allowed disabled:bg-ke disabled:text-muc-phu')}>
              <ArrowUp size={20} aria-hidden="true" />
            </button>
          </div>
        </form>
      )}
    </div>,
    document.body,
  );
};
