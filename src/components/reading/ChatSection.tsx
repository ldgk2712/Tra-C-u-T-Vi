import { ArrowUp, Square } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { SUGGESTED_QUESTIONS } from '../../core/readings';
import type { Chart } from '../../core/types';
import { Link } from '../../lib/router';
import { streamChat, type ChatMessage } from '../../services/ai';
import { toBirth, type Profile } from '../../services/profiles';
import { Prose } from './Prose';

const MAX = 600;

export default function ChatSection({ profile, chart, base, query }: { profile: Profile; chart: Chart; base: string; query: string }) {
  const { token } = useAuth();
  // Hội thoại chỉ giữ trong phiên của tab trình duyệt.
  const storageKey = `astrotuvi.chat.${profile.id}`;
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try { return JSON.parse(sessionStorage.getItem(storageKey) ?? '[]'); } catch { return []; }
  });
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const abort = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const running = draft !== null;

  useEffect(() => () => abort.current?.abort(), []);
  useEffect(() => { try { sessionStorage.setItem(storageKey, JSON.stringify(messages)); } catch { /* không bắt buộc phải lưu */ } }, [messages, storageKey]);

  const ask = async (history: ChatMessage[]) => {
    const controller = new AbortController();
    abort.current = controller;
    setMessages(history);
    setError(null);
    setDraft('');
    requestAnimationFrame(() => end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' }));
    let partial = '';
    try {
      const { text } = await streamChat(toBirth(profile, chart.info.viewYear), history, token, (t) => { partial = t; setDraft(t); }, controller.signal);
      setMessages([...history, { role: 'model', text }]);
    } catch (e) {
      if (controller.signal.aborted) { if (partial) setMessages([...history, { role: 'model', text: partial }]); }
      else setError(e instanceof Error ? e.message : 'Chưa nhận được câu trả lời.');
    } finally {
      setDraft(null);
    }
  };

  const send = (text: string) => {
    const question = text.trim();
    if (!question || running) return;
    setInput('');
    // Câu trước bị lỗi thì thay bằng câu mới, để lượt hỏi và trả lời luôn xen kẽ.
    const history = messages.at(-1)?.role === 'user' ? messages.slice(0, -1) : messages;
    void ask([...history, { role: 'user', text: question }]);
  };
  const submit = (e: FormEvent) => { e.preventDefault(); send(input); };

  const palaceHref = (id: string) => `${base}/luan-giai/cung/${id}${query}`;
  const empty = messages.length === 0 && !running;

  return (
    <div className="shell pt-8">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-3xl">Hỏi về lá số này</h2>
          {messages.length > 0 && !running && <button type="button" className="link min-h-11 text-sm" onClick={() => { setMessages([]); setError(null); }}>Bắt đầu lại</button>}
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink-2"><strong className="font-semibold text-seal">Trợ lý AI</strong> trả lời dựa trên lá số của {profile.name}, năm xem {chart.info.viewYear}. Nội dung tham khảo theo tín ngưỡng Tử Vi. Đừng nhập tên thật, số điện thoại hay thông tin nhạy cảm. <Link className="link" href="/phuong-phap">Dữ liệu gửi đi đâu?</Link></p>

        {empty && (
          <ul className="mt-6 border-t border-ink">
            {SUGGESTED_QUESTIONS.map((q) => (
              <li key={q} className="border-b border-line"><button type="button" className="min-h-12 w-full py-2.5 text-left hover:text-seal" onClick={() => send(q)}>{q}</button></li>
            ))}
          </ul>
        )}

        <div className="mt-6 space-y-7" role="log" aria-label="Hội thoại">
          {messages.map((m, i) => m.role === 'user'
            ? <p key={i} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap bg-wash px-4 py-3 [overflow-wrap:anywhere]">{m.text}</p>
            : <div key={i} className="border-l-2 border-gold pl-4"><Prose compact chart={chart} text={m.text} palaceHref={palaceHref} /></div>)}
          {running && (
            <div className="border-l-2 border-gold pl-4" aria-busy>
              {draft ? <Prose compact chart={chart} text={draft} palaceHref={palaceHref} /> : <p className="flex items-center gap-3 text-ink-2"><span className="animate-blink size-2 rotate-45 bg-seal" aria-hidden />Đang xem các cung liên quan…</p>}
            </div>
          )}
          {error && (
            <p role="alert" className="border-l-2 border-seal bg-seal-wash px-4 py-3 text-sm">{error}{' '}
              <button type="button" className="link" onClick={() => void ask(messages)}>Hỏi lại</button>
            </p>
          )}
        </div>
        <div ref={end} />

        <form onSubmit={submit} className="sticky bottom-14 z-20 mt-6 bg-paper pb-3 pt-2 md:bottom-0 md:pb-6">
          <div className="flex items-end gap-2 rounded-[4px] border border-line-strong bg-white p-1.5 focus-within:outline-2 focus-within:outline-bronze">
            <textarea
              value={input} rows={1} maxLength={MAX} aria-label="Câu hỏi của bạn" placeholder="Nhập câu hỏi về lá số"
              className="field-sizing-content max-h-40 min-h-11 flex-1 resize-none bg-transparent px-2.5 py-2.5 outline-none"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(input); } }}
            />
            {running
              ? <button type="button" className="btn btn-line !px-3" aria-label="Dừng trả lời" onClick={() => abort.current?.abort()}><Square size={16} /></button>
              : <button type="submit" className="btn btn-seal !px-3" aria-label="Gửi câu hỏi" disabled={!input.trim()}><ArrowUp size={18} /></button>}
          </div>
        </form>
      </div>
    </div>
  );
}
