import React, { useState } from 'react';
import { annualBase, PALACE_MEANING, STAR_MEANING } from '../data/glossary';
import type { Star } from '../data/mockData';
import {
  ageRange, branchName, ELEMENT_NAME, ELEMENT_TEXT, formatCanChi, getDecades, getRelations, mainStarText, palaceName, parseStar, type ChartData,
} from '../lib/chartView';
import { cn } from '../lib/utils';
import { Button } from './ui/Button';

const StarGroup: React.FC<{ title: string; stars: Star[] }> = ({ title, stars }) => {
  const [open, setOpen] = useState<string | null>(null);
  if (!stars.length) return null;
  const active = stars.find((s) => s.name === open);
  const info = active && parseStar(active);
  return (
    <div className="mt-4">
      <h4 className="text-sm font-semibold">{title} <span className="font-normal text-muc-phu">({stars.length})</span></h4>
      <div className="mt-1 flex flex-wrap gap-x-1 gap-y-0">
        {stars.map((star) => {
          const { name, code, element } = parseStar(star);
          return (
            <button
              key={star.name}
              type="button"
              aria-expanded={open === star.name}
              onClick={() => setOpen(open === star.name ? null : star.name)}
              className={cn('-ml-1.5 min-h-8 rounded-[4px] px-1.5 text-sm decoration-1 underline-offset-4 hover:underline pointer-coarse:-my-1 pointer-coarse:min-h-10', ELEMENT_TEXT[element], open === star.name && 'font-semibold underline')}
            >
              {name}{code && ` ${code}`}
            </button>
          );
        })}
      </div>
      {info && (
        <p className="mt-1 bg-mat px-3 py-2 text-sm" aria-live="polite">
          <strong className={cn('font-semibold', ELEMENT_TEXT[info.element])}>{info.name}</strong>
          {`, hành ${ELEMENT_NAME[info.element]}${info.status ? `, thế ${info.status.toLocaleLowerCase('vi')}` : ''}. `}
          {STAR_MEANING[annualBase(info.name)] ?? 'Chưa có giải nghĩa cho sao này. Bạn có thể hỏi AI để biết thêm.'}
        </p>
      )}
    </div>
  );
};

interface PalaceDetailProps {
  chart: ChartData;
  palaceId: string;
  showAnnualStars: boolean;
  onSelect: (id: string) => void;
  onRead?: (id: string) => void;
  hasReading?: boolean;
}

export const PalaceDetail: React.FC<PalaceDetailProps> = ({ chart, palaceId, showAnnualStars, onSelect, onRead, hasReading }) => {
  const palace = chart.palaces.find((p) => p.id === palaceId);
  if (!palace) return null;

  const name = palaceName(palace);
  const { tamHop, xungChieu } = getRelations(palace.id);
  const related = [
    { label: 'Tam hợp', id: tamHop[0] },
    { label: 'Tam hợp', id: tamHop[1] },
    { label: 'Xung chiếu', id: xungChieu },
  ].map((r) => ({ ...r, palace: chart.palaces.find((p) => p.id === r.id)! }));
  const decade = getDecades(chart).find((d) => d.palace.id === palace.id)!;
  const annual = palace.annualStars ?? [];

  return (
    <section id="chi-tiet-cung" aria-labelledby="palace-title" className="scroll-mt-20">
      <h2 id="palace-title" className="text-4xl font-bold leading-tight text-tim">{name} tại {branchName(palace.id)}</h2>
      <p className="mt-1.5">{PALACE_MEANING[name]}</p>
      {palace.isThan && <p className="mt-2 text-sm">Cung an Thân: từ trung vận trở đi, cung này ảnh hưởng rõ hơn đến cuộc đời bạn.</p>}
      {(palace.isTuan || palace.isTriet) && (
        <p className="mt-2 text-sm">Cung có {[palace.isTuan && 'Tuần', palace.isTriet && 'Triệt'].filter(Boolean).join(' và ')}, làm giảm bớt tác động của các sao đóng tại đây, cả tốt lẫn xấu.</p>
      )}

      {onRead && (
        <Button className="mt-5 w-full sm:w-auto" onClick={() => onRead(palace.id)}>
          {hasReading ? `Đọc luận giải cung ${name}` : `Luận giải cung ${name}`}
        </Button>
      )}

      <div className="mt-6 border-t border-ke pt-5">
        <h3 className="text-[1.375rem] font-bold leading-tight">Chính tinh</h3>
        {palace.mainStars.length === 0 ? (
          <p className="mt-2 text-sm">Vô chính diệu: cung không có chính tinh. Khi xem, người ta mượn chính tinh của cung xung chiếu là {palaceName(related[2].palace)} ({mainStarText(related[2].palace)}).</p>
        ) : (
          <dl className="mt-2 space-y-3">
            {palace.mainStars.map((star) => {
              const s = parseStar(star);
              return (
                <div key={star.name}>
                  <dt className="flex flex-wrap items-baseline gap-x-2">
                    <span className={cn('font-serif text-[1.375rem] font-bold', ELEMENT_TEXT[s.element])}>{s.name}</span>
                    <span className="text-sm text-muc-phu">Hành {ELEMENT_NAME[s.element]}{s.status && `, thế ${s.status.toLocaleLowerCase('vi')}`}</span>
                  </dt>
                  <dd className="text-sm">{STAR_MEANING[s.name]}</dd>
                </div>
              );
            })}
          </dl>
        )}
        <StarGroup key={`g${palace.id}`} title="Cát tinh" stars={palace.goodStars} />
        <StarGroup key={`b${palace.id}`} title="Sát tinh, bại tinh" stars={palace.badStars} />
        {showAnnualStars && <StarGroup key={`a${palace.id}`} title={`Sao lưu năm ${chart.centralInfo.viewYear}`} stars={annual} />}
      </div>

      <div className="mt-6 border-t border-ke pt-5">
        <h3 className="text-[1.375rem] font-bold leading-tight">Cung chiếu về {name}</h3>
        <ul className="mt-1.5">
          {related.map(({ label, id, palace: p }) => (
            <li key={id}>
              <button type="button" onClick={() => onSelect(id)} className="grid min-h-11 w-full grid-cols-[5.5rem_1fr] items-center gap-x-3 text-left text-sm transition-colors hover:text-tim">
                <span className="text-muc-phu">{label}</span>
                <span><span className="font-semibold">{palaceName(p)}</span>, {mainStarText(p)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 border-t border-ke pt-5 text-sm">
        <h3 className="text-[1.375rem] font-bold leading-tight">Đại vận tại cung này</h3>
        <p className="mt-1.5 tabular-nums">
          {ageRange(palace)} tuổi, từ năm {decade.fromYear} đến {decade.fromYear + 9}.
          {decade.current && ` Bạn đang ở đại vận này (${chart.centralInfo.age} tuổi, năm xem ${chart.centralInfo.viewYear}).`}
        </p>
        <p className="mt-1 text-muc-phu">Can chi cung: {formatCanChi(palace.canChi)}. Nguyệt hạn: {palace.bottomRight.toLocaleLowerCase('vi')}.</p>
      </div>
    </section>
  );
};
