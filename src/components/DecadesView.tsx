import React, { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { PALACE_MEANING } from '../data/glossary';
import { ageRange, ageText, getDecades, mainStarText, palaceName, yearBranchId, yearCanChi, type ChartData, type Decade } from '../lib/chartView';
import { cn } from '../lib/utils';
import { Magnitude } from './Magnitude';
import { Button } from './ui/Button';

interface DecadesViewProps {
  chart: ChartData;
  onOpenPalace: (id: string) => void;
  onOpenYear: (year: number, palaceId: string) => void;
  onRead: () => void;
}

const WIDE = '(min-width: 1280px)';
const useWide = () => useSyncExternalStore(
  (notify) => {
    const media = window.matchMedia(WIDE);
    media.addEventListener('change', notify);
    return () => media.removeEventListener('change', notify);
  },
  () => window.matchMedia(WIDE).matches,
);

const counts = (d: Decade) => ({ good: d.palace.goodStars.length, bad: d.palace.badStars.length });

/** Mỗi sao một chấm, năm chấm một nhóm để đếm nhanh. */
const Dots: React.FC<{ count: number; code: string; className: string }> = ({ count, code, className }) => (
  <span className="flex flex-wrap gap-y-1 xl:min-h-9 xl:max-w-[4.75rem] xl:content-start">
    {Array.from({ length: count }, (_, i) => <Magnitude key={i} code={code} className={cn(className, i % 5 === 4 ? 'mr-1.5 xl:mr-0.5' : 'mr-0.5')} />)}
  </span>
);

export const DecadesView: React.FC<DecadesViewProps> = ({ chart, onOpenPalace, onOpenYear, onRead }) => {
  const decades = getDecades(chart);
  const info = chart.centralInfo;
  const now = decades.find((d) => d.current);
  const [pickedId, setPickedId] = useState((now ?? decades[0]).palace.id);
  const picked = decades.find((d) => d.palace.id === pickedId) ?? decades[0];
  const wide = useWide();

  // Dưới 1280px chi tiết mở ngay dưới hàng vừa bấm; giữ hàng đó đứng yên khi hàng phía trên gập lại.
  const anchor = useRef<{ row: HTMLElement; top: number } | null>(null);
  const pick = (id: string, row: HTMLElement) => {
    anchor.current = { row, top: row.getBoundingClientRect().top };
    setPickedId(id);
  };
  useLayoutEffect(() => {
    if (anchor.current) window.scrollBy(0, anchor.current.row.getBoundingClientRect().top - anchor.current.top);
    anchor.current = null;
  }, [pickedId]);

  const viewYear = parseInt(info.viewYear, 10);
  const name = palaceName(picked.palace);

  const detail = (
    <section aria-labelledby="decade-title" className={cn('grid gap-8 bg-men lg:grid-cols-[minmax(0,26rem)_1fr] lg:gap-14', wide ? 'mt-[3px] p-8' : 'px-4 pb-7 pt-5 md:px-6')}>
      <div>
        <h2 id="decade-title" className="chu-lon text-[2rem] text-son md:text-[2.5rem]">{ageText(picked.palace)} tuổi, cung {name}</h2>
        <p className="mt-3 text-[1.0625rem] tabular-nums">Từ năm {picked.fromYear} đến {picked.fromYear + 9}. {PALACE_MEANING[name]}</p>
        <p className="mt-2">Chính tinh: {mainStarText(picked.palace)}.</p>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
          <Button onClick={() => onOpenPalace(picked.palace.id)}>Xem cung {name}</Button>
          <Button variant="text" onClick={onRead}>Luận giải đại vận</Button>
        </div>
      </div>
      <div>
        <h3 className="text-xl font-bold">Từng năm trong đại vận</h3>
        <p className="mt-1">Lưu Thái Tuế mỗi năm đóng ở một cung khác nhau. Bấm một năm để mở lá số theo năm đó.</p>
        <ul className="ghep mt-4 sm:grid-cols-2">
          {Array.from({ length: 10 }, (_, i) => picked.fromYear + i).map((year) => {
            const palace = chart.palaces.find((p) => p.id === yearBranchId(year))!;
            return (
              <li key={year}>
                <button type="button" onClick={() => onOpenYear(year, palace.id)} className={cn('grid min-h-12 w-full grid-cols-[3rem_5.5rem_1fr] items-center gap-2 px-3 py-2 text-left leading-snug transition-colors focus-visible:-outline-offset-3', year === viewYear ? 'on-muc' : 'bg-lien hover:bg-ngoc')}>
                  <span className="font-bold tabular-nums">{year}</span>
                  <span className="text-[0.9375rem] text-muc-phu">{yearCanChi(year)}</span>
                  <span>{palaceName(palace)}{year === viewYear && <span className="font-semibold">, đang xem</span>}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );

  return (
    <div className="khung pb-12 pt-4 md:pt-6">
      <h1 className="chu-lon text-[2.5rem] md:text-[3.5rem]">12 đại vận</h1>
      <p className="mt-3 max-w-2xl text-[1.0625rem]">
        Mỗi đại vận dài 10 năm và đi qua một cung. {now ? `Ở tuổi ${info.age}, bạn đang ở đại vận thứ ${decades.indexOf(now) + 1}, cung ${palaceName(now.palace)}.` : `Ở tuổi ${info.age}, lá số chưa bước vào đại vận nào.`}
      </p>
      <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 font-medium">
        <span className="inline-flex items-center gap-2"><Magnitude code="V" className="size-3" />mỗi chấm đặc là một cát tinh</span>
        <span className="inline-flex items-center gap-2"><Magnitude code="H" className="size-3.5 text-son-dam" />mỗi vòng rỗng là một sát tinh hoặc bại tinh</span>
        <span className="font-normal">Đây là số sao trong cung, không phải điểm tốt xấu.</span>
      </p>

      <div role="group" aria-label="Chọn đại vận" className="ghep mt-6 max-sm:-mx-4 xl:grid-cols-12">
        {decades.map((d) => {
          const { good, bad } = counts(d);
          const active = d.palace.id === picked.palace.id;
          return (
            <React.Fragment key={d.palace.id}>
              <button
                type="button" aria-pressed={wide ? active : undefined} aria-expanded={wide ? undefined : active} onClick={(e) => pick(d.palace.id, e.currentTarget)}
                aria-label={`${ageRange(d.palace)} tuổi, cung ${palaceName(d.palace)}, ${mainStarText(d.palace)}, ${good} cát tinh, ${bad} sát bại tinh${d.current ? ', đại vận hiện tại' : ''}`}
                className={cn(
                  'grid min-w-0 grid-cols-[5.5rem_1fr] items-start gap-x-3 px-4 py-3 text-left transition-colors focus-visible:z-10 focus-visible:-outline-offset-3 md:grid-cols-[7rem_16rem_1fr] md:px-6 xl:flex xl:flex-col xl:items-stretch xl:px-2.5 xl:py-3',
                  d.current ? 'on-muc' : d.past ? 'bg-ngoc-dam hover:bg-lien' : 'bg-men hover:bg-white',
                  active && 'shadow-[inset_0_0_0_4px_var(--color-son)]',
                )}
              >
                <span>
                  <span className="block text-lg font-bold leading-tight tabular-nums">{ageRange(d.palace)}</span>
                  <span className="block text-sm tabular-nums">{d.fromYear}–{d.fromYear + 9}</span>
                </span>
                <span className="min-w-0 xl:mt-3 xl:min-h-[7.5rem]">
                  <span className="block text-lg font-bold leading-tight xl:[font-stretch:88%]">{palaceName(d.palace)}</span>
                  <span className="block text-[0.9375rem] leading-snug">{mainStarText(d.palace)}</span>
                  {d.current && <span className="block font-bold text-tia">Bạn {info.age} tuổi</span>}
                </span>
                <span className="col-span-2 mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 md:col-span-1 md:mt-1 xl:mt-auto xl:flex-col xl:items-start" aria-hidden="true">
                  <Dots count={good} code="V" className="size-2.5" />
                  <Dots count={bad} code="H" className={cn('size-3', d.current ? 'text-tia' : 'text-son-dam')} />
                </span>
              </button>
              {!wide && active && detail}
            </React.Fragment>
          );
        })}
      </div>

      {wide && detail}
    </div>
  );
};
