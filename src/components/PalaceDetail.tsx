import React, { useState } from 'react';
import { annualBase, PALACE_MEANING, STAR_MEANING } from '../data/glossary';
import type { Star } from '../data/mockData';
import {
  ageRange, branchName, ELEMENT_NAME, ELEMENT_TEXT, formatCanChi, getDecades, getRelations, mainStarText, palaceName, parseStar, type ChartData,
} from '../lib/chartView';
import { cn } from '../lib/utils';
import { Magnitude } from './Magnitude';
import { Button } from './ui/Button';

/** Sao phụ xếp hai cột; chạm một sao thì giải nghĩa mở ngay dưới hàng đó. */
const StarTable: React.FC<{ titles: [string, string?]; left: Star[]; right: Star[] }> = ({ titles, left, right }) => {
  const [open, setOpen] = useState<string | null>(null);
  const rows = Array.from({ length: Math.max(left.length, right.length) }, (_, i) => [left[i], right[i]]);
  return (
    <div className="mt-4">
      <div className="grid grid-cols-2 gap-x-4 text-sm font-semibold text-muc-phu">{titles.map((t) => t && <h3 key={t}>{t}</h3>)}</div>
      {rows.map((row, i) => {
        const active = row.find((s) => s && s.name === open);
        const info = active && parseStar(active);
        return (
          <React.Fragment key={i}>
            <div className="grid grid-cols-2 gap-x-4">
              {row.map((star, col) => {
                if (!star) return <span key={col}>{i === 0 && titles[col] && 'Không có'}</span>;
                const { name, code, element } = parseStar(star);
                return (
                  <button
                    key={col} type="button" aria-expanded={open === star.name} onClick={() => setOpen(open === star.name ? null : star.name)}
                    className={cn('min-h-8 text-left font-semibold leading-snug decoration-2 underline-offset-4 hover:underline pointer-coarse:min-h-11', ELEMENT_TEXT[element], open === star.name && 'underline')}
                  >
                    {name}{code && ` ${code}`}
                  </button>
                );
              })}
            </div>
            {info && (
              <p className="mb-2 bg-lien px-3 py-2.5 text-[0.9375rem]" role="status">
                <strong className={cn('font-bold', ELEMENT_TEXT[info.element])}>{info.name}</strong>
                {`, hành ${ELEMENT_NAME[info.element]}${info.status ? `, thế ${info.status.toLocaleLowerCase('vi')}` : ''}. `}
                {STAR_MEANING[annualBase(info.name)] ?? 'Chưa có giải nghĩa cho sao này. Bạn có thể hỏi AI để biết thêm.'}
              </p>
            )}
          </React.Fragment>
        );
      })}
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

  const annual = showAnnualStars ? palace.annualStars ?? [] : [];

  return (
    <section id="chi-tiet-cung" aria-labelledby="palace-title" className="scroll-mt-14 bg-men px-4 pb-6 pt-4 md:px-6 md:pt-5 xl:px-5">
      <div className="grid gap-x-10 md:grid-cols-2 xl:block">
        <div>
          <h2 id="palace-title" className="chu-lon text-[2rem] text-son md:text-[2.5rem]">{name} tại {branchName(palace.id)}</h2>
          <dl className="mt-3 space-y-3">
            {palace.mainStars.map((star) => {
              const s = parseStar(star);
              return (
                <div key={star.name}>
                  <dt className={cn('flex flex-wrap items-center gap-x-2 text-xl font-bold', ELEMENT_TEXT[s.element])}>
                    <Magnitude code={s.code} />{s.name}
                    <span className="text-base font-medium text-muc-phu">hành {ELEMENT_NAME[s.element]}{s.status && `, thế ${s.status.toLocaleLowerCase('vi')}`}</span>
                  </dt>
                  <dd>{STAR_MEANING[s.name]}</dd>
                </div>
              );
            })}
          </dl>
          {palace.mainStars.length === 0 && (
            <p className="mt-2">Vô chính diệu: cung không có chính tinh. Khi xem, người ta mượn chính tinh của cung xung chiếu là {palaceName(related[2].palace)} ({mainStarText(related[2].palace)}).</p>
          )}
          <StarTable key={`phu-${palace.id}`} titles={['Cát tinh', 'Sát tinh, bại tinh']} left={palace.goodStars} right={palace.badStars} />
          {annual.length > 0 && <StarTable key={`luu-${palace.id}`} titles={[`Sao lưu ${chart.centralInfo.viewYear}`]} left={annual.filter((_, i) => i % 2 === 0)} right={annual.filter((_, i) => i % 2 === 1)} />}
          <p className="mt-2 text-sm text-muc-phu">Bấm tên sao để xem giải nghĩa.</p>
        </div>

        <div className="mt-6 space-y-3 md:mt-1 xl:mt-6">
          <p className="text-[1.0625rem]">{PALACE_MEANING[name]}</p>
          {palace.isThan && <p>Cung an Thân: từ trung vận trở đi, cung này ảnh hưởng rõ hơn đến cuộc đời bạn.</p>}
          {(palace.isTuan || palace.isTriet) && (
            <p>Cung có {[palace.isTuan && 'Tuần', palace.isTriet && 'Triệt'].filter(Boolean).join(' và ')}, làm giảm bớt tác động của các sao đóng tại đây, cả tốt lẫn xấu.</p>
          )}
          <p className="tabular-nums">
            Đại vận {ageRange(palace)} tuổi, từ năm {decade.fromYear} đến {decade.fromYear + 9}.
            {decade.current && ` Bạn đang ở đại vận này, ${chart.centralInfo.age} tuổi vào năm ${chart.centralInfo.viewYear}.`} Can chi cung {formatCanChi(palace.canChi)}, nguyệt hạn {palace.bottomRight.toLocaleLowerCase('vi')}.
          </p>

          {onRead && (
            <Button className="mt-2 w-full" onClick={() => onRead(palace.id)}>
              {hasReading ? `Đọc luận giải cung ${name}` : `Luận giải cung ${name}`}
            </Button>
          )}

          <div className="pt-3">
            <h3 className="text-xl font-bold">Đọc cùng ba cung</h3>
            <ul className="ghep mt-2">
              {related.map(({ label, id, palace: p }) => (
                <li key={id}>
                  <button type="button" onClick={() => onSelect(id)} className="min-h-14 w-full bg-lien px-3 py-2 text-left leading-snug transition-colors hover:bg-ngoc">
                    <span className="flex justify-between gap-3"><span className="font-bold">{palaceName(p)}</span><span className="text-sm">{label}</span></span>
                    <span className="block text-[0.9375rem]">{mainStarText(p)}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};
