import React, { useState } from 'react';
import { PALACE_MEANING, STAR_MEANING } from '../data/glossary';
import type { Element } from '../data/mockData';
import {
  ageText, birthSummary, branchName, ELEMENT_NAME, ELEMENT_TEXT, elementOf, findPalace, getDecades, mainStarText, palaceName, parseStar, STATUS, yearBranchId, type ChartData,
} from '../lib/chartView';
import { cn } from '../lib/utils';
import { ChartBoard } from './ChartBoard';
import { LifeLine } from './LifeLine';
import { Magnitude } from './Magnitude';
import { SkyNote } from './SkyNote';
import { Button } from './ui/Button';

interface OverviewViewProps {
  chart: ChartData;
  onOpenPalace: (id: string) => void;
  onDecades: () => void;
  onReading: () => void;
  onChart: () => void;
  saveSlot?: React.ReactNode;
}

const RELATION: Record<string, [string, string]> = {
  'Cục sinh Bản Mệnh': ['Cục sinh bản mệnh', 'Hoàn cảnh nâng đỡ bạn, làm việc thường thuận hơn.'],
  'Bản Mệnh sinh Cục': ['Bản mệnh sinh Cục', 'Bạn thường phải bỏ công sức ra trước cho hoàn cảnh quanh mình.'],
  'Cục hòa Bản Mệnh': ['Cục hòa bản mệnh', 'Bạn và hoàn cảnh cùng nhịp, dễ hòa hợp với môi trường.'],
  'Cục khắc Bản Mệnh': ['Cục khắc bản mệnh', 'Hoàn cảnh hay thử thách bạn, cần bền bỉ hơn.'],
  'Bản Mệnh khắc Cục': ['Bản mệnh khắc Cục', 'Bạn phải chủ động chế ngự hoàn cảnh để đi lên.'],
};
const ELEMENT_BG: Record<Element, string> = { kim: 'bg-kim', moc: 'bg-moc', thuy: 'bg-thuy', hoa: 'bg-hoa', tho: 'bg-tho' };

export const OverviewView: React.FC<OverviewViewProps> = ({ chart, onOpenPalace, onDecades, onReading, onChart, saveSlot }) => {
  const { palaces, centralInfo: info } = chart;
  const birth = birthSummary(info);
  const menh = findPalace(palaces, 'Mệnh') ?? palaces[0];
  const than = palaces.find((p) => p.isThan);
  const decades = getDecades(chart);
  const decade = decades.find((d) => d.current);
  const yearPalace = palaces.find((p) => p.id === yearBranchId(parseInt(info.viewYear, 10)));
  const [litId, setLitId] = useState(menh.id);
  const lit = palaces.find((p) => p.id === litId) ?? menh;
  const litName = palaceName(lit);

  const why = [
    lit === than && 'Thân an tại đây nên cung này rõ dần từ trung vận.',
    lit === decade?.palace && `Bạn đi qua cung này từ ${ageText(lit)} tuổi, đến hết năm ${decade.fromYear + 9}.`,
    lit === yearPalace && `Lưu Thái Tuế năm ${info.viewYear} đóng tại đây, chuyện trong năm dễ lộ rõ ở mặt này.`,
  ].filter(Boolean).join(' ');

  const pick = (palace: typeof menh | undefined) => palace && (
    <button type="button" aria-pressed={palace.id === litId} onClick={() => setLitId(palace.id)}
      className={cn('py-1 underline decoration-[3px] underline-offset-[6px] transition-colors [font:inherit] [font-stretch:inherit]', palace.id === litId ? 'text-son-dam decoration-son' : 'decoration-muc/40 hover:decoration-son')}>
      {palaceName(palace)}
    </button>
  );

  const byStatus = Object.entries(STATUS).map(([code, label]) => ({
    code, label,
    stars: palaces.flatMap((p) => p.mainStars.map((s) => ({ ...parseStar(s), palace: p }))).filter((s) => s.code === code),
  }));
  const fromMenh = info.cucMenhRelation.startsWith('Bản Mệnh');
  const source = / (sinh|khắc) /.test(info.cucMenhRelation) ? { fromMenh, element: elementOf(fromMenh ? info.menh : info.cuc) } : null;
  const [relation, relationNote] = RELATION[info.cucMenhRelation] ?? ['Chưa xác định quan hệ Cục và Mệnh', ''];

  return (
    <>
      <div className="khung pt-3 md:pt-2">
        <h1 className="sr-only">Tổng quan lá số của {info.name}</h1>
        <div className="grid gap-x-10 gap-y-7 xl:grid-cols-[minmax(0,1fr)_26rem]">
          <div className="min-w-0 max-sm:-mx-4">
            <ChartBoard chart={chart} selectedId={litId} onSelect={setLitId} />
          </div>

          <div className="flex min-w-0 flex-col items-start gap-7">
            <p className="chu-lon text-[1.875rem] leading-[1.28] md:text-[2.75rem] md:leading-[1.22]">
              Cung {pick(menh)} {menh.mainStars.length ? `có ${mainStarText(menh).replace(', ', ' và ')}` : 'không có chính tinh'}.
              {than && than !== menh && <> Nửa đời sau nghiêng về <span className="whitespace-nowrap">{pick(than)}.</span></>}
              {than === menh && ' Thân cũng an tại đây.'}
              {decade && <> Mười năm này đi qua <span className="whitespace-nowrap">{decade.palace === menh ? 'chính cung đó' : pick(decade.palace)}.</span></>}
            </p>

            <div className="w-full bg-men p-5 max-sm:-mx-4 max-sm:w-[calc(100%+2rem)] max-sm:px-4" aria-live="polite">
              <h2 className="chu-lon text-2xl">{litName} tại {branchName(lit.id)}</h2>
              <p className="mt-2 text-[1.0625rem]">{PALACE_MEANING[litName]} {why}</p>
              {lit.mainStars.map((star) => {
                const s = parseStar(star);
                return <p key={s.name} className="mt-2 text-[1.0625rem]"><strong className={cn('font-bold', ELEMENT_TEXT[s.element])}>{s.name}.</strong> {STAR_MEANING[s.name]}</p>;
              })}
              <Button variant="text" className="mt-1" onClick={() => onOpenPalace(lit.id)}>Xem mọi sao trong cung {litName}</Button>
            </div>

            <div className="flex w-full flex-wrap items-center gap-x-6 gap-y-1">
              <Button className="max-sm:w-full" onClick={onReading}>Đọc luận giải</Button>
              <Button variant="text" onClick={onChart}>Mở lá số đầy đủ</Button>
              {saveSlot}
            </div>
          </div>
        </div>
        <SkyNote info={info} className="mt-4" />
      </div>

      <section className="khung mt-16 md:mt-24" aria-labelledby="life-title">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <h2 id="life-title" className="chu-lon text-[2rem] md:text-[2.75rem]">{decade ? `Bạn đang ở chặng thứ ${decades.indexOf(decade) + 1} trong 12 chặng` : '12 chặng của đời người'}</h2>
          <Button variant="text" onClick={onDecades}>Xem từng đại vận</Button>
        </div>
        <LifeLine decades={decades} age={parseInt(info.age, 10)} onOpen={onOpenPalace} />
        {!decade && <p className="mt-3">Ở tuổi {info.age} (năm {info.viewYear}), lá số chưa bước vào đại vận đầu tiên.</p>}
      </section>

      <section className="on-muc mt-16 py-12 md:mt-24 md:py-20" aria-labelledby="status-title">
        <div className="khung">
          <h2 id="status-title" className="chu-lon max-w-[18ch] text-[2rem] md:text-[2.75rem]">14 chính tinh của bạn sáng đến đâu</h2>
          <p className="mt-3 max-w-[60ch] text-[1.0625rem] text-lien">Cùng một ngôi sao, đóng ở cung hợp thì sáng (Miếu), đóng ở cung không hợp thì tối (Hãm). Bấm tên sao để mở cung chứa nó.</p>
          <dl className="mt-10 grid gap-x-8 gap-y-7 md:grid-cols-5">
            {byStatus.map(({ code, label, stars }) => (
              <div key={code} className="grid grid-cols-[6.5rem_1fr] items-start gap-x-3 md:block">
                <dt className="flex items-center gap-2.5 text-lg font-bold max-md:min-h-11 md:flex-col md:items-start md:gap-4"><Magnitude code={code} className="size-6 md:size-11" />{label}</dt>
                <dd className="grid grid-cols-2 gap-x-3 md:mt-2 md:block">
                  {stars.length === 0 && <span className="col-span-2 flex min-h-11 items-center text-muc-phu">Không có sao nào</span>}
                  {stars.map((s) => (
                    <button key={s.name} type="button" onClick={() => onOpenPalace(s.palace.id)}
                      className="group block min-h-11 py-1.5 text-left leading-snug">
                      <span className={cn('block text-xl font-bold group-hover:underline group-hover:underline-offset-4', ELEMENT_TEXT[s.element])}>{s.name}</span>
                      <span className="block text-sm text-muc-phu">cung {palaceName(s.palace)}</span>
                    </button>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="khung grid gap-x-10 gap-y-6 py-16 md:py-24 lg:grid-cols-2 lg:items-center" aria-labelledby="element-title">
        <div>
          <h2 id="element-title" className="chu-lon text-[2rem] md:text-[2.75rem]">{relation}</h2>
          <p className="mt-3 max-w-[46ch] text-[1.0625rem]">{relationNote} Bản mệnh là con người bạn, Cục là hoàn cảnh bạn sống trong đó.</p>
          <p className="mt-3 max-w-[46ch] text-[1.0625rem]">{info.amDuong}, sinh {birth.lunar} âm lịch, {info.age} tuổi âm vào năm {info.viewYear}.</p>
        </div>
        <div className="relative grid grid-cols-2 max-sm:-mx-4">
          {[['Bản mệnh', info.menh], ['Cục', info.cuc]].map(([label, value]) => {
            const element = elementOf(value);
            return (
              <div key={label} className={cn('flex min-h-44 min-w-0 flex-col justify-between p-4 text-white md:min-h-56 md:p-6', label === 'Cục' ? 'pl-10 md:pl-14' : 'pr-10', element ? ELEMENT_BG[element] : 'bg-muc')}>
                <p className="text-lg font-semibold">{label}</p>
                <p><span className="chu-lon block text-[3rem] leading-none md:text-[4.5rem]">{element && ELEMENT_NAME[element]}</span><span className="mt-2 block font-semibold md:text-lg">{value}</span></p>
              </div>
            );
          })}
          {/* Mũi nhọn chỉ chiều sinh hoặc khắc giữa hai hành */}
          {source && (
            <span aria-hidden="true" className={cn('absolute left-1/2 top-1/2 h-16 w-8 -translate-y-1/2', source.fromMenh ? '[clip-path:polygon(0_0,100%_50%,0_100%)]' : '-translate-x-full [clip-path:polygon(100%_0,0_50%,100%_100%)]', source.element && ELEMENT_BG[source.element])} />
          )}
        </div>
      </section>
    </>
  );
};
