import React from 'react';
import { ArrowRight } from 'lucide-react';
import {
  ageRange, birthSummary, ELEMENT_TEXT, findPalace, getDecades, mainStarText, palaceName, parseStar, STATUS, yearBranchId, type ChartData,
} from '../lib/chartView';
import { cn } from '../lib/utils';
import { ChartBoard } from './ChartBoard';
import { ElementWheel } from './ElementWheel';
import { Button } from './ui/Button';

interface OverviewViewProps {
  chart: ChartData;
  onOpenPalace: (id: string) => void;
  onDecades: () => void;
  onReading: () => void;
  onChart: () => void;
  onAsk: () => void;
  saveSlot?: React.ReactNode;
}

export const OverviewView: React.FC<OverviewViewProps> = ({ chart, onOpenPalace, onDecades, onReading, onChart, onAsk, saveSlot }) => {
  const { palaces, centralInfo: info } = chart;
  const birth = birthSummary(info);
  const menh = findPalace(palaces, 'Mệnh');
  const than = palaces.find((p) => p.isThan);
  const decades = getDecades(chart);
  const decade = decades.find((d) => d.current);
  const yearPalace = palaces.find((p) => p.id === yearBranchId(parseInt(info.viewYear, 10)));

  const anchors = [
    menh && { id: menh.id, label: 'Bạn là ai', palace: menh, note: 'Cung Mệnh nói về tính cách và tố chất.' },
    than && { id: than.id, label: 'Nửa đời sau nghiêng về', palace: than, note: `Thân an tại cung ${palaceName(than)}.` },
    decade && { id: decade.palace.id, label: 'Mười năm này', palace: decade.palace, note: `Đại vận ${ageRange(decade.palace)} tuổi, đến hết năm ${decade.fromYear + 9}.` },
    yearPalace && { id: yearPalace.id, label: `Năm ${info.viewYear} ${info.viewYearCanChi}`, palace: yearPalace, note: yearPalace === menh ? 'Lưu Thái Tuế đóng tại cung Mệnh: năm nay nổi bật nhất là chuyện của chính bạn.' : 'Cung có Lưu Thái Tuế, nơi chuyện trong năm dễ lộ rõ.' },
  ].filter((a) => !!a);

  const byStatus = Object.entries(STATUS).map(([code, label]) => ({
    code, label,
    stars: palaces.flatMap((p) => p.mainStars.map((s) => ({ ...parseStar(s), palace: p }))).filter((s) => s.code === code),
  }));

  return (
    <div className="khung pb-20 pt-6 md:pt-10">
      <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-[2.5rem] font-bold leading-[1.08] [overflow-wrap:anywhere] md:text-[3.25rem]">{info.name}</h1>
          <p className="mt-2 text-muc-phu">
            Sinh {birth.solar} dương lịch, {birth.lunar} âm lịch, giờ {birth.hourBranch}. {info.amDuong}, {info.age} tuổi âm vào năm {info.viewYear}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <Button onClick={onReading}>Đọc luận giải</Button>
          {saveSlot}
        </div>
      </header>

      <section aria-label="Bốn điểm chính của lá số" className="mt-8 grid grid-cols-2 border-y border-ke xl:grid-cols-4">
        {anchors.map((a, i) => (
          <button
            key={a.label} type="button" onClick={() => onOpenPalace(a.id)}
            className={cn(
              'group flex min-w-0 flex-col items-start border-ke py-4 pr-3 text-left focus-visible:z-10 sm:py-5 sm:pr-5',
              i % 2 === 1 && 'border-l pl-3 sm:pl-5', i > 1 && 'border-t xl:border-t-0', i === 2 && 'xl:border-l xl:pl-5',
            )}
          >
            <span className="text-sm text-muc-phu">{a.label}</span>
            <span className="mt-1 font-serif text-2xl font-bold leading-tight group-hover:text-tim sm:text-[1.75rem]">{palaceName(a.palace)}</span>
            <span className="mt-0.5 font-medium">{mainStarText(a.palace)}</span>
            <span className="mt-1.5 text-sm text-muc-phu">{a.note}</span>
          </button>
        ))}
      </section>

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,34rem)_minmax(0,1fr)] lg:gap-x-14 xl:grid-rows-[auto_1fr]">
        <section aria-labelledby="mini-title" className="xl:row-span-2">
          <div className="mb-4 flex min-h-11 items-center justify-between gap-4">
            <h2 id="mini-title" className="text-[1.75rem] font-bold leading-tight">Lá số 12 cung</h2>
            <Button variant="text" onClick={onChart}>Mở lá số đầy đủ <ArrowRight size={16} aria-hidden="true" /></Button>
          </div>
          <ChartBoard chart={chart} selectedId={menh?.id ?? null} onSelect={onOpenPalace} />
          <p className="mt-4 text-sm text-muc-phu">Đường nối cho thấy cung Mệnh cùng hai cung tam hợp và cung đối diện. Bấm một cung để xem chi tiết.</p>
        </section>

          <section aria-labelledby="element-title">
            <h2 id="element-title" className="mb-4 flex min-h-11 items-center text-[1.75rem] font-bold leading-tight">Bản mệnh và Cục</h2>
            <ElementWheel info={info} />
          </section>

          <section aria-labelledby="status-title" className="lg:col-span-2 xl:col-span-1">
            <h2 id="status-title" className="text-[1.75rem] font-bold leading-tight">14 chính tinh đang mạnh hay yếu</h2>
            <p className="mt-1.5 text-sm text-muc-phu">Miếu là sáng nhất, Hãm là tối nhất. Bấm tên sao để mở cung chứa sao đó.</p>
            <dl className="mt-3">
              {byStatus.map(({ code, label, stars }) => (
                <div key={code} className="grid grid-cols-[4.5rem_1fr] items-baseline border-t border-ke">
                  <dt className="py-2.5 text-sm font-semibold">{label} <span className="font-normal text-muc-phu">{code}</span></dt>
                  <dd className="flex flex-wrap gap-x-4">
                    {stars.length === 0 && <span className="py-2.5 text-sm text-muc-phu">Không có sao nào</span>}
                    {stars.map((s) => (
                      <button key={s.name} type="button" onClick={() => onOpenPalace(s.palace.id)} aria-label={`${s.name}, cung ${palaceName(s.palace)}`}
                        className={cn('min-h-11 font-serif text-lg font-bold underline-offset-4 hover:underline', ELEMENT_TEXT[s.element])}>
                        {s.name}
                      </button>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
      </div>

      <section className="mt-14" aria-labelledby="ruler-title">
        <div className="mb-4 flex items-end justify-between gap-4">
          <h2 id="ruler-title" className="text-[1.75rem] font-bold leading-tight">Bạn đang ở đâu trên đường đời</h2>
          <Button variant="text" onClick={onDecades}>Xem 12 đại vận <ArrowRight size={16} aria-hidden="true" /></Button>
        </div>
        <ol className="grid grid-cols-3 gap-px border border-vien bg-vien sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-12">
          {decades.map((d) => (
            <li key={d.palace.id} aria-current={d.current ? 'step' : undefined} className={cn('min-w-0 px-2 py-2.5 lg:max-xl:px-1.5', d.current ? 'on-tim' : d.past ? 'bg-[#d9e1e3]' : 'bg-mat')}>
              <span className="block text-sm font-semibold tabular-nums">{ageRange(d.palace)}</span>
              <span className={cn('block text-sm lg:max-xl:text-[13px]', d.current ? 'text-white' : 'text-muc-phu')}>{palaceName(d.palace)}</span>
            </li>
          ))}
        </ol>
        {!decade && <p className="mt-2 text-sm text-muc-phu">Ở tuổi {info.age} (năm {info.viewYear}), lá số chưa bước vào đại vận đầu tiên.</p>}
      </section>

      <section className="on-dem mt-14 flex flex-col gap-6 px-6 py-8 lg:flex-row lg:items-center lg:justify-between md:px-10">
        <div className="max-w-xl">
          <h2 className="text-[1.75rem] font-bold leading-tight">Đọc lời giải cho lá số này</h2>
          <p className="mt-2 text-dem-phu">AI viết bài dựa trên đúng các sao trong 12 cung: toàn lá số, từng cung, tám chủ đề đời sống, hoặc câu hỏi riêng của bạn.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button variant="light" onClick={onReading}>Chọn bài luận giải</Button>
          <Button variant="secondary" className="border-dem-vien bg-transparent text-dem-chu hover:border-white hover:text-white" onClick={onAsk}>Hỏi AI</Button>
        </div>
      </section>
    </div>
  );
};
