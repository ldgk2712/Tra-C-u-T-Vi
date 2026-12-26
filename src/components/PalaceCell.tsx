import React from 'react';
import type { Palace, Star } from '../data/mockData';
import { ageRange, branchName, ELEMENT_TEXT, formatCanChi, isTransform, mainStarText, palaceName, parseStar } from '../lib/chartView';
import { cn } from '../lib/utils';

export type PalaceRole = 'selected' | 'tam-hop' | 'xung-chieu' | 'none';

interface PalaceCellProps {
  palace: Palace;
  role: PalaceRole;
  showAnnualStars: boolean;
  currentDecade: boolean;
  onSelect: (id: string) => void;
}

const Aux: React.FC<{ star: Star }> = ({ star }) => {
  const { name, code, element } = parseStar(star);
  const annual = name.startsWith('L.');
  return (
    <span className={cn(ELEMENT_TEXT[element], annual && 'italic', isTransform(name) && 'font-semibold')}>
      {name.replace(/ /g, '\u00a0')}{code && <span className="font-semibold">{'\u00a0'}{code}</span>}
    </span>
  );
};

const ROLE_TEXT = { selected: 'đang chọn', 'tam-hop': 'tam hợp', 'xung-chieu': 'xung chiếu', none: '' };

export const PalaceCell: React.FC<PalaceCellProps> = ({ palace, role, showAnnualStars, currentDecade, onSelect }) => {
  const annual = showAnnualStars ? palace.annualStars ?? [] : [];
  // Sao lưu xếp sau, chia hai cột như bố cục lá số truyền thống.
  const left = [...palace.goodStars, ...annual.filter((_, i) => i % 2 === 0)];
  const right = [...palace.badStars, ...annual.filter((_, i) => i % 2 === 1)];
  const name = palaceName(palace);

  return (
    <button
      type="button"
      onClick={() => onSelect(palace.id)}
      aria-pressed={role === 'selected'}
      aria-label={[`Cung ${name} tại ${branchName(palace.id)}`, palace.isThan && 'an Thân', mainStarText(palace), `đại vận ${ageRange(palace)} tuổi`, ROLE_TEXT[role]].filter(Boolean).join(', ')}
      className={cn(
        'relative flex size-full min-w-0 flex-col items-stretch px-1.5 pb-3.5 pt-3 text-left transition-colors duration-150 @min-[600px]:px-2 @min-[840px]:px-2.5',
        'focus-visible:z-20 focus-visible:-outline-offset-3',
        role === 'selected' && 'on-tim focus-visible:outline-white',
        (role === 'tam-hop' || role === 'xung-chieu') && 'bg-tim-nhat hover:bg-[#ecdfee]',
        role === 'none' && 'bg-mat hover:bg-[#f0ebf2]',
      )}
    >
      <span className="flex items-baseline justify-between gap-1 text-xs leading-tight">
        <span className="font-semibold text-muc @min-[600px]:text-[13px]">
          {name}
          {palace.isThan && <span className={cn('ml-1 hidden rounded-[2px] px-1 font-semibold @min-[840px]:inline-block', role === 'selected' ? 'bg-white text-tim' : 'bg-tim text-white')}>Thân</span>}
        </span>
        <span className="hidden whitespace-nowrap text-muc-phu @min-[600px]:inline">{formatCanChi(palace.canChi)}</span>
      </span>

      <span className="mt-1 flex flex-col font-serif font-bold leading-[1.15] lining-nums [font-variant-ligatures:none] @min-[600px]:mb-1.5 @min-[600px]:mt-0.5">
        {palace.mainStars.length === 0 && (
          <span className="text-sm font-medium leading-[1.15] text-muc-phu @min-[600px]:text-base">Vô chính diệu</span>
        )}
        {palace.mainStars.map((star) => {
          const { name: starName, code, element } = parseStar(star);
          return (
            <span key={star.name} className={cn(ELEMENT_TEXT[element], 'text-[0.875rem] @min-[600px]:text-[1.1875rem] @min-[840px]:text-xl')}>
              {starName}{'\u00a0'}<span className="font-medium">{code}</span>
            </span>
          );
        })}
      </span>

      {/* Mật độ vừa: sao phụ chảy dòng */}
      <span className="hidden flex-col gap-1 text-xs leading-[1.4] @min-[600px]:flex @min-[840px]:hidden">
        {left.length > 0 && <span className="flex flex-wrap gap-x-2">{left.map((s) => <Aux key={s.name} star={s} />)}</span>}
        {right.length > 0 && <span className="flex flex-wrap gap-x-2 border-t border-ke pt-1">{right.map((s) => <Aux key={s.name} star={s} />)}</span>}
      </span>

      {/* Mật độ đủ: cát trái, hung phải */}
      <span className="hidden justify-between gap-1.5 text-[13px] leading-[1.32] @min-[840px]:flex">
        <span className="flex flex-col">{left.map((s) => <Aux key={s.name} star={s} />)}</span>
        <span className="flex flex-col items-end text-right">{right.map((s) => <Aux key={s.name} star={s} />)}</span>
      </span>

      {palace.isThan && <span className={cn('mt-1.5 self-start rounded-[2px] px-1 text-xs font-semibold leading-[1.4] @min-[840px]:hidden', role === 'selected' ? 'bg-white text-tim' : 'bg-tim text-white')}>Thân</span>}
      <span className="mt-auto flex items-baseline justify-between gap-1 pt-1.5 text-xs leading-tight tabular-nums text-muc-phu">
        <span className={cn(currentDecade && 'font-semibold text-muc underline decoration-2 underline-offset-3')}>{ageRange(palace)}</span>
        <span className="hidden @min-[600px]:inline">{palace.bottomRight}</span>
      </span>
    </button>
  );
};
