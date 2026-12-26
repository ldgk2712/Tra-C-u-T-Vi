import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ChevronDown } from 'lucide-react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { deepAnalysisCategories } from '../data/deepAnalysisCategories';
import { PALACE_MEANING } from '../data/glossary';
import { getSelfTopics } from '../data/selfTopics';
import type { ReadingKind, Readings } from '../hooks/useReadings';
import { palacePayload, readingPayload } from '../lib/aiPayload';
import { BRANCHES, palaceName, type ChartData } from '../lib/chartView';
import { cn } from '../lib/utils';
import { analyzeHolisticChart, analyzeTuVi, answerSelfUnderstandingCategory } from '../services/gemini';
import { PalaceMap } from './PalaceMap';
import { Button } from './ui/Button';
import { ErrorBox } from './ui/ErrorBox';

export interface ReadingTarget {
  kind: ReadingKind;
  key: string;
  /** Bắt đầu viết ngay khi mở, dùng cho nút "Luận giải…" ở màn hình khác. */
  start?: boolean;
}

interface ReadingViewProps {
  chart: ChartData;
  readings: Readings;
  target: ReadingTarget | null;
  onTarget: (target: ReadingTarget | null) => void;
  onCreate: () => void;
}

interface Item extends ReadingTarget {
  title: string;
  covers: string;
  request: () => Promise<string | undefined>;
}

const GROUPS: { kind: ReadingKind; label: string }[] = [
  { kind: 'holistic', label: 'Toàn lá số' },
  { kind: 'palaces', label: 'Từng cung' },
  { kind: 'self', label: 'Theo chủ đề' },
  { kind: 'deep', label: 'Câu hỏi sâu' },
];

const Waiting: React.FC<{ title: string }> = ({ title }) => {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div className="mt-6">
      <p role="status">AI đang đọc các sao và viết bài “{title}”…</p>
      <p className="mt-1 text-sm tabular-nums text-muc-phu">{seconds >= 3 && `Đã chờ ${seconds} giây. `}Bạn có thể chuyển sang màn hình khác, bài viết sẽ vẫn được giữ lại.</p>
      <div className="dong-cho mt-8 max-w-[68ch] space-y-3" aria-hidden="true">
        {[92, 100, 84, 96, 60].map((w) => <div key={w} className="h-4 bg-ke/60" style={{ width: `${w}%` }} />)}
      </div>
    </div>
  );
};

export const ReadingView: React.FC<ReadingViewProps> = ({ chart, readings, target, onTarget, onCreate }) => {
  const { palaces, centralInfo: info } = chart;
  const [group, setGroup] = useState<ReadingKind>(target?.kind ?? 'holistic');
  const [openCategory, setOpenCategory] = useState('');
  const articleRef = useRef<HTMLElement>(null);

  const items = useMemo<Item[]>(() => {
    const payload = () => readingPayload(palaces);
    const topics = getSelfTopics(info.viewYear);
    // Bài tiểu vận đang đọc vẫn ở lại sau khi đổi sang năm xem khác.
    const otherYear = target?.kind === 'self' && !topics.some((t) => t.id === target.key) ? target.key.match(/^tieu-van-(\d+)$/)?.[1] : undefined;
    if (otherYear) topics.push(...getSelfTopics(otherYear).filter((t) => t.id === target?.key));
    return [
      {
        kind: 'holistic', key: '', title: 'Luận giải toàn lá số',
        covers: 'Cách cục chính, tam hợp Mệnh Tài Quan, các cung quan trọng, điểm mạnh, khuyết điểm và lời khuyên.',
        request: () => analyzeHolisticChart(payload(), info),
      },
      ...BRANCHES.flatMap(({ id }) => {
        const palace = palaces.find((p) => p.id === id);
        if (!palace) return [];
        const { name, stars } = palacePayload(palace);
        return [{ kind: 'palaces' as const, key: id, title: `Cung ${palaceName(palace)}`, covers: PALACE_MEANING[palaceName(palace)], request: () => analyzeTuVi(name, stars, payload(), info) }];
      }),
      ...topics.map((t) => ({
        kind: 'self' as const, key: t.id, title: t.label, covers: t.qs.join(', '),
        request: () => answerSelfUnderstandingCategory(payload(), t.name, t.qs, info),
      })),
      ...deepAnalysisCategories.flatMap((c) => c.questions.map((q) => ({
        kind: 'deep' as const, key: `${c.id}-${q}`, title: q, covers: c.title.replace(/^\d+\.\s*/, ''),
        request: () => answerSelfUnderstandingCategory(payload(), c.title, [q], info),
      }))),
    ];
  }, [palaces, info, target]);

  const listed = items.filter((i) => i.kind === group);

  const active = target ? items.find((i) => i.kind === target.kind && i.key === target.key) : undefined;
  const text = active && readings.text(active.kind, active.key);
  const status = active && readings.status(active.kind, active.key);
  const writtenFor = active && readings.writtenFor(active.kind, active.key);

  useEffect(() => { if (target) setGroup(target.kind); }, [target]);

  useEffect(() => {
    if (target?.start && active && !text && !status && !info.isMock) void readings.run(active.kind, active.key, active.request);
    // Chỉ chạy khi mở một bài mới từ màn hình khác.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  const open = (item: Item, start: boolean) => {
    onTarget({ kind: item.kind, key: item.key });
    if (start && !readings.text(item.kind, item.key) && readings.status(item.kind, item.key) !== 'loading') {
      void readings.run(item.kind, item.key, item.request);
    }
    window.scrollTo({ top: 0 });
    requestAnimationFrame(() => articleRef.current?.focus({ preventScroll: true }));
  };

  // Mục lục lấy từ tiêu đề Markdown, theo đúng thứ tự hiện trong bài.
  const headings = (text ?? '').match(/^#{1,4} .+$/gm)?.map((h) => h.replace(/^#+\s*/, '').replace(/[*_`]/g, '')) ?? [];
  const jumpTo = (index: number) => articleRef.current?.querySelectorAll('.bai-doc :is(h1, h2, h3, h4)')[index]?.scrollIntoView();

  const noteOf = (id: string) => (readings.status('palaces', id) === 'loading' ? 'loading' as const : readings.text('palaces', id) ? 'done' as const : undefined);

  // Bài tiểu vận gắn với một năm: đổi năm thì mở bài của năm mới, không ghi đè bài cũ.
  const rewrite = (item: Item) => {
    const current = item.key.startsWith('tieu-van-') ? items.find((i) => i.key === `tieu-van-${info.viewYear}`) : undefined;
    if (current) open(current, true);
    else void readings.run(item.kind, item.key, item.request);
  };

  const suggestions = [
    { item: items[0], why: 'Bức tranh chung: cách cục, điểm mạnh, khuyết điểm. Nên đọc trước.' },
    { item: items.find((i) => i.title === 'Cung Mệnh'), why: 'Tính cách và tố chất của riêng bạn.' },
    { item: items.find((i) => i.key === 'xu-huong-dai-van'), why: 'Bạn đang ở chặng nào và mười năm tới ra sao.' },
  ].flatMap(({ item, why }) => (item ? [{ item, why }] : []));

  if (info.isMock) {
    return (
      <div className="khung max-w-3xl py-12 md:py-20">
        <h1 className="text-4xl font-bold leading-tight">Lá số mẫu không có luận giải</h1>
        <p className="mt-3 text-muc-phu">AI chỉ viết bài cho lá số thật. Lập lá số của bạn để đọc luận giải toàn lá số, từng cung và từng chủ đề.</p>
        <Button className="mt-6" onClick={onCreate}>Lập lá số của bạn</Button>
      </div>
    );
  }

  const renderRow = (item: Item) => {
    const on = active?.kind === item.kind && active.key === item.key;
    const done = !!readings.text(item.kind, item.key);
    const loading = readings.status(item.kind, item.key) === 'loading';
    return (
      <button type="button" aria-current={on ? 'true' : undefined} onClick={() => open(item, true)}
        className={cn('flex min-h-11 w-full items-center gap-3 px-3 py-2 text-left text-[0.9375rem] leading-snug transition-colors', on ? 'bg-tim-nhat font-semibold text-tim' : 'hover:bg-tim-nhat')}>
        <span className="flex-1">{item.title}</span>
        {loading && <span className="text-xs font-normal text-muc-phu">Đang viết…</span>}
        {done && !loading && <span className="flex items-center gap-1 text-xs font-normal text-muc-phu"><Check size={14} aria-hidden="true" />Đã có bài</span>}
      </button>
    );
  };

  return (
    <div className="khung pb-20 pt-6 md:pt-10 lg:grid lg:grid-cols-[21rem_minmax(0,1fr)] lg:gap-14">
      {active && <h1 className="sr-only lg:hidden">Luận giải</h1>}
      <div className={cn('lg:block', active && 'hidden')}>
        <h1 className="text-4xl font-bold leading-tight">Luận giải</h1>
        <div role="group" aria-label="Loại luận giải" className="mt-5 grid grid-cols-2 gap-px border border-vien bg-vien">
          {GROUPS.map((g) => (
            <button key={g.kind} type="button" aria-pressed={group === g.kind} onClick={() => setGroup(g.kind)}
              className={cn('min-h-11 text-sm font-semibold transition-colors focus-visible:z-10', group === g.kind ? 'bg-tim text-white' : 'bg-mat hover:bg-tim-nhat')}>
              {g.label}
            </button>
          ))}
        </div>

        <div className="mt-4 divide-y divide-ke border-y border-ke">
          {group === 'holistic' && listed.map((item) => (
            <div key="h" className="py-4">
              {!text && <p className="text-sm text-muc-phu">{item.covers}</p>}
              {text && <p className="text-sm">Đang đọc bài toàn lá số.</p>}
              {!(active?.kind === 'holistic' && text) && <Button className="mt-4 w-full" disabled={readings.status('holistic') === 'loading'} onClick={() => open(item, true)}>
                {readings.status('holistic') === 'loading' ? 'Đang viết…' : readings.text('holistic') ? 'Đọc bài đã có' : 'Luận giải toàn lá số'}
              </Button>}
            </div>
          ))}
          {group === 'palaces' && (
            <div className="py-4">
              <PalaceMap
                palaces={palaces}
                selectedId={active?.kind === 'palaces' ? active.key : null}
                onSelect={(id) => { const item = listed.find((i) => i.key === id); if (item) open(item, true); }}
                noteOf={noteOf}
              />
              <p className="mt-3 text-sm text-muc-phu">Bấm một cung để AI viết bài. Bài có sẵn thì mở ra ngay.</p>
            </div>
          )}
          {group === 'self' && listed.map((item) => <React.Fragment key={item.key}>{renderRow(item)}</React.Fragment>)}
          {group === 'deep' && deepAnalysisCategories.map((c) => {
            const expanded = openCategory === c.id;
            return (
              <div key={c.id}>
                <button type="button" aria-expanded={expanded} onClick={() => setOpenCategory(expanded ? '' : c.id)} className="flex min-h-12 w-full items-center gap-3 px-3 text-left text-[0.9375rem] font-semibold hover:bg-tim-nhat">
                  <span className="flex-1">{c.title.replace(/^\d+\.\s*/, '')}</span>
                  <ChevronDown size={18} strokeWidth={1.75} aria-hidden="true" className={cn('text-muc-phu transition-transform', expanded && 'rotate-180')} />
                </button>
                {expanded && <div className="pb-2 pl-3">{listed.filter((i) => i.key.startsWith(`${c.id}-`)).map((item) => <React.Fragment key={item.key}>{renderRow(item)}</React.Fragment>)}</div>}
              </div>
            );
          })}
        </div>

        {active && status !== 'loading' && headings.length > 2 && (
          <nav aria-label="Mục trong bài" className="sticky top-20 mt-8 hidden max-h-[calc(100dvh-6rem)] overflow-y-auto lg:block">
            <p className="text-sm font-semibold">Trong bài này</p>
            <ul className="mt-1">
              {headings.map((h, i) => (
                <li key={`${i}-${h}`}><button type="button" onClick={() => jumpTo(i)} className="min-h-9 w-full py-1.5 text-left text-sm leading-snug text-muc-phu hover:text-tim">{h}</button></li>
              ))}
            </ul>
          </nav>
        )}
      </div>

      <article ref={articleRef} tabIndex={-1} aria-label={active?.title ?? 'Bài luận giải'} className={cn('min-w-0 outline-none lg:block lg:border-l lg:border-ke lg:pl-14', !active && (group === 'holistic' ? 'max-lg:mt-10' : 'hidden'))}>
        {!active && (
          <div className="max-w-3xl">
            <h2 className="text-[1.75rem] font-bold leading-tight">Nên đọc trước</h2>
            <ul className="mt-4 border-b border-ke">
              {suggestions.filter(({ item }) => item.kind !== 'holistic' || group !== 'holistic').map(({ item, why }) => (
                <li key={item.title} className="border-t border-ke">
                  <button type="button" onClick={() => open(item, true)} className="group w-full py-4 text-left">
                    <span className="block font-serif text-[1.375rem] font-bold leading-tight group-hover:text-tim">{item.title}</span>
                    <span className="mt-1 block text-sm text-muc-phu">{why}</span>
                  </button>
                </li>
              ))}
            </ul>
            {group !== 'palaces' && (
              <>
                <h2 className="mt-12 text-[1.75rem] font-bold leading-tight">Hoặc chọn một cung</h2>
                <PalaceMap
                  className="mt-4 md:aspect-[2/1]" showStars palaces={palaces} onSelect={(id) => { const item = items.find((i) => i.kind === 'palaces' && i.key === id); if (item) open(item, true); }}
                  noteOf={noteOf}
                >
                  <p className="bg-dem px-2"><span className="block font-serif text-lg font-bold leading-tight [overflow-wrap:anywhere] md:text-2xl">{info.name}</span><span className="mt-1 block text-xs text-dem-phu md:text-sm">Bấm một cung để đọc</span></p>
                </PalaceMap>
              </>
            )}
          </div>
        )}
        {active && (
          <>
            <Button variant="text" className="-ml-2 mb-2 lg:hidden" onClick={() => onTarget(null)}><ArrowLeft size={17} aria-hidden="true" />Chọn bài khác</Button>
            <h2 className="max-w-[24ch] text-4xl font-bold leading-[1.12] text-tim md:text-[2.75rem]">{active.title}</h2>
            <p className="mt-2 max-w-[68ch] text-sm text-muc-phu">{active.covers}</p>

            {status === 'loading' && <Waiting title={active.title} />}

            {typeof status === 'object' && (
              <div className="mt-6">
                <ErrorBox title="Chưa viết được bài này" action="Thử lại" onRetry={() => void readings.run(active.kind, active.key, active.request)}>{status.error}</ErrorBox>
              </div>
            )}

            {status !== 'loading' && text && (
              <>
                {writtenFor && writtenFor !== info.viewYear && (
                  <p className="mt-5 max-w-[68ch] bg-tim-nhat px-4 py-3 text-sm">
                    Bài này viết cho năm xem {writtenFor}, còn lá số đang xem năm {info.viewYear}.{' '}
                    <button type="button" className="font-semibold text-tim underline underline-offset-4" onClick={() => rewrite(active)}>{active.key.startsWith('tieu-van-') ? `Đọc tiểu vận ${info.viewYear}` : `Viết lại cho năm ${info.viewYear}`}</button>
                  </p>
                )}
                <div className="bai-doc mt-7"><Markdown remarkPlugins={[remarkGfm, remarkMath]} rehypePlugins={[rehypeKatex]}>{text}</Markdown></div>
                <p className="mt-10 max-w-[68ch] border-t border-ke pt-4 text-sm text-muc-phu">Bài do AI viết từ các sao trên lá số, chỉ để tham khảo. Đừng dùng thay cho lời khuyên y tế, pháp lý hay tài chính.</p>
              </>
            )}

            {!status && !text && (
              <Button className="mt-6" onClick={() => void readings.run(active.kind, active.key, active.request)}>Luận giải</Button>
            )}
          </>
        )}
      </article>
    </div>
  );
};
