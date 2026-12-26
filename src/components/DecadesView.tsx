import React, { useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { PALACE_MEANING } from '../data/glossary';
import { ageRange, ageText, branchName, getDecades, mainStarText, palaceName, yearBranchId, yearCanChi, type ChartData, type Decade } from '../lib/chartView';
import { cn } from '../lib/utils';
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

export const DecadesView: React.FC<DecadesViewProps> = ({ chart, onOpenPalace, onOpenYear, onRead }) => {
  const decades = getDecades(chart);
  const info = chart.centralInfo;
  const now = decades.find((d) => d.current);
  const [pickedId, setPickedId] = useState((now ?? decades[0]).palace.id);
  const picked = decades.find((d) => d.palace.id === pickedId) ?? decades[0];
  const maxGood = Math.max(...decades.map((d) => counts(d).good));
  const maxBad = Math.max(...decades.map((d) => counts(d).bad));
  const max = Math.max(maxGood, maxBad, 1);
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
    <section aria-labelledby="decade-title" className={cn('grid gap-8 lg:grid-cols-[minmax(0,24rem)_1fr] lg:gap-14', wide ? 'mt-10' : 'bg-nen px-3 pb-8 pt-6')}>
      <div>
        <h2 id="decade-title" className="text-4xl font-bold leading-tight text-tim">{ageText(picked.palace)} tuổi, cung {name}</h2>
        <p className="mt-2 tabular-nums">Từ năm {picked.fromYear} đến {picked.fromYear + 9}. {PALACE_MEANING[name]}</p>
        <p className="mt-2 text-sm">Chính tinh: {mainStarText(picked.palace)}.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Button onClick={() => onOpenPalace(picked.palace.id)}>Xem cung {name}</Button>
          <Button variant="secondary" onClick={onRead}>Luận giải đại vận</Button>
        </div>
      </div>
      <div>
        <h3 className="text-[1.375rem] font-bold leading-tight">Từng năm trong đại vận</h3>
        <p className="mt-1 text-sm text-muc-phu">Lưu Thái Tuế mỗi năm đóng ở một cung khác nhau. Bấm một năm để mở lá số theo năm đó.</p>
        <ul className="mt-3 grid grid-cols-2 gap-x-5 sm:gap-x-8 lg:grid-cols-1 xl:grid-cols-2">
          {Array.from({ length: 10 }, (_, i) => picked.fromYear + i).map((year) => {
            const palace = chart.palaces.find((p) => p.id === yearBranchId(year))!;
            return (
              <li key={year} className="border-t border-ke">
                <button type="button" onClick={() => onOpenYear(year, palace.id)} className="grid min-h-11 w-full grid-cols-[2.5rem_1fr] sm:grid-cols-[3rem_5rem_1fr] items-center gap-2 py-2 text-left text-sm leading-snug hover:text-tim">
                  <span className="font-semibold tabular-nums">{year}</span>
                  <span className="hidden text-muc-phu sm:inline">{yearCanChi(year)}</span>
                  <span>{palaceName(palace)}<span className="max-sm:hidden"> ({branchName(palace.id)})</span>{year === viewYear && <strong className="font-semibold text-tim">, đang xem</strong>}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );

  return (
    <div className="khung pb-20 pt-6 md:pt-10">
      <h1 className="text-[2.5rem] font-bold leading-[1.08] md:text-[3.25rem]">12 đại vận</h1>
      <p className="mt-3 max-w-2xl text-muc-phu">
        Mỗi đại vận dài 10 năm và đi qua một cung. {now ? `Ở tuổi ${info.age}, bạn đang ở đại vận thứ ${decades.indexOf(now) + 1}, cung ${palaceName(now.palace)}.` : `Ở tuổi ${info.age}, lá số chưa bước vào đại vận nào.`}
      </p>

      <figure className="mt-8">
        <figcaption className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-muc-phu">
          <span className="inline-flex items-center gap-2"><span className="size-3 bg-tim" />Số cát tinh</span>
          <span className="inline-flex items-center gap-2"><span className="size-3 border border-muc bg-[repeating-linear-gradient(45deg,var(--color-muc)_0_1.5px,transparent_1.5px_4px)]" />Số sát tinh, bại tinh</span>
          <span>Đây là số sao trong cung, không phải điểm tốt xấu.</span>
        </figcaption>

        <div role="group" aria-label="Chọn đại vận" className="grid gap-px border border-vien bg-vien xl:grid-cols-12">
          {decades.map((d) => {
            const { good, bad } = counts(d);
            const active = d.palace.id === picked.palace.id;
            return (
              <React.Fragment key={d.palace.id}>
              <button
                type="button" aria-pressed={wide ? active : undefined} aria-expanded={wide ? undefined : active} onClick={(e) => pick(d.palace.id, e.currentTarget)}
                aria-label={`${ageRange(d.palace)} tuổi, cung ${palaceName(d.palace)}, ${mainStarText(d.palace)}, ${good} cát tinh, ${bad} sát bại tinh${d.current ? ', đại vận hiện tại' : ''}`}
                className={cn(
                  'grid min-w-0 grid-cols-[5.25rem_1fr] items-center md:grid-cols-[6rem_16rem_1fr] gap-x-3 px-3 py-2.5 text-left transition-colors focus-visible:z-10 focus-visible:-outline-offset-3 xl:flex xl:flex-col xl:items-stretch xl:px-2 xl:py-3',
                  active ? 'bg-tim-nhat' : 'bg-mat hover:bg-[#f0ebf2]',
                )}
              >
                <span className="xl:order-2 xl:mt-3">
                  <span className="block text-sm font-semibold tabular-nums">{ageRange(d.palace)}</span>
                  <span className="block text-xs tabular-nums text-muc-phu">{d.fromYear}–{d.fromYear + 9}</span>
                </span>
                <span className="min-w-0 xl:order-3 xl:mt-1.5 xl:min-h-[4.75rem]">
                  <span className="flex flex-wrap items-baseline gap-x-2 font-serif text-lg font-bold leading-tight">
                    {palaceName(d.palace)}
                    {d.current && <span className="rounded-[2px] bg-tim px-1.5 font-sans text-xs font-semibold leading-[1.6] text-white">Hiện tại</span>}
                  </span>
                  <span className="block text-xs text-muc-phu">{mainStarText(d.palace)}</span>
                </span>

                {/* Mobile: hai thanh ngang */}
                <span className="col-span-2 mt-2 flex md:col-span-1 md:mt-0 flex-col gap-1 xl:hidden" aria-hidden="true">
                  <span className="flex items-center gap-2 text-xs tabular-nums"><span className="h-2 bg-tim" style={{ width: `${(good / max) * 85}%` }} />{good}</span>
                  <span className="flex items-center gap-2 text-xs tabular-nums"><span className="h-2 border border-muc bg-[repeating-linear-gradient(45deg,var(--color-muc)_0_1.5px,transparent_1.5px_4px)]" style={{ width: `${(bad / max) * 85}%` }} />{bad}</span>
                </span>

                {/* Desktop: cột đối xứng qua trục */}
                <span className="hidden xl:order-1 xl:flex xl:flex-col" aria-hidden="true">
                  <span className="flex flex-col items-center justify-end text-xs font-semibold tabular-nums" style={{ height: `${(maxGood / max) * 5.25 + 1.75}rem` }}>
                    {good}<span className="mt-1 w-7 bg-tim" style={{ height: `${(good / max) * 5.25}rem` }} />
                  </span>
                  <span className="flex flex-col items-center border-t border-muc text-xs font-semibold tabular-nums" style={{ height: `${(maxBad / max) * 5.25 + 1.75}rem` }}>
                    <span className="mb-1 w-7 border border-t-0 border-muc bg-[repeating-linear-gradient(45deg,var(--color-muc)_0_1.5px,transparent_1.5px_4px)]" style={{ height: `${(bad / max) * 5.25}rem` }} />{bad}
                  </span>
                </span>
              </button>
              {!wide && active && detail}
              </React.Fragment>
            );
          })}
        </div>
      </figure>

      {wide && detail}
    </div>
  );
};
