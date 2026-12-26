import React from 'react';
import type { Palace, Star } from '../data/mockData';
import { ageRange, branchName, ELEMENT_TEXT, formatCanChi, isTransform, mainStarText, palaceName, parseStar } from '../lib/chartView';
import { cn } from '../lib/utils';
import { Magnitude } from './Magnitude';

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
  return (
    <span className={cn(ELEMENT_TEXT[element], name.startsWith('L.') && 'italic', isTransform(name) && 'font-bold')}>
      {name.replace(/ /g, '\u00a0')}{code && <span className="font-bold">{'\u00a0'}{code}</span>}
    </span>
  );
};

const ROLE_TEXT = { selected: 'đang chọn', 'tam-hop': 'tam hợp', 'xung-chieu': 'xung chiếu', none: '' };

export const PalaceCell: React.FC<PalaceCellProps> = ({ palace, role, showAnnualStars, currentDecade, onSelect }) => {
  const annual = showAnnualStars ? palace.annualStars ?? [] : [];
  // Sao lưu xếp sau, chia hai cột như bố cục lá số truyền thống.
  const left = [...palace.goodStars, ...annual.filter((_, i) => i % 2 === 0)];
  const right = [...palace.badStars, ...annual.filter((_, i) => i % 2 === 1)];
  const transforms = [...palace.goodStars, ...palace.badStars].filter((s) => isTransform(parseStar(s).name));
  const name = palaceName(palace);

  return (
    <button
      type="button"
      onClick={() => onSelect(palace.id)}
      aria-pressed={role === 'selected'}
      aria-label={[`Cung ${name} tại ${branchName(palace.id)}`, palace.isThan && 'an Thân', mainStarText(palace), `đại vận ${ageRange(palace)} tuổi`, ROLE_TEXT[role]].filter(Boolean).join(', ')}
      className={cn(
        'relative flex size-full min-w-0 flex-col items-stretch px-[5px] pb-2 pt-1.5 text-left @max-[350px]:px-1 transition-colors duration-150 @min-[600px]:px-2.5 @min-[600px]:py-2 @min-[840px]:px-3',
        'focus-visible:z-20 focus-visible:-outline-offset-3',
        role === 'none' || role === 'selected' ? 'bg-men hover:bg-white' : 'bg-lien hover:bg-[#e6f1ea]',
        role === 'selected' && 'shadow-[inset_0_0_0_4px_var(--color-son)] @max-[599px]:shadow-[inset_0_0_0_3px_var(--color-son)]',
      )}
    >
      <span className="flex items-baseline justify-between gap-1 leading-tight">
        <span className={cn('whitespace-nowrap text-sm font-bold [font-stretch:80%] @max-[350px]:text-[0.8125rem] @min-[600px]:text-[0.9375rem] @min-[600px]:[font-stretch:100%]', role === 'selected' && 'text-son')}>{name}</span>
        <span className="hidden whitespace-nowrap text-[0.8125rem] text-muc-phu @min-[600px]:inline">{formatCanChi(palace.canChi)}</span>
      </span>

      <span className="mt-1 flex flex-col font-bold leading-[1.2] @min-[600px]:mb-1.5">
        {palace.mainStars.length === 0 && (
          <span className="text-[0.8125rem] font-medium text-muc-phu [font-stretch:80%] @min-[600px]:text-base @min-[600px]:[font-stretch:100%]">Vô chính diệu</span>
        )}
        {palace.mainStars.map((star) => {
          const { name: starName, code, element } = parseStar(star);
          return (
            <span key={star.name} className={cn(ELEMENT_TEXT[element], 'flex items-center gap-[3px] whitespace-nowrap text-[0.9375rem] !leading-[1.25] tracking-[-0.01em] [font-stretch:75%] @max-[350px]:gap-0.5 @max-[350px]:text-xs  @min-[600px]:gap-1.5 @min-[600px]:tracking-normal @min-[600px]:text-lg @min-[600px]:[font-stretch:88%] @min-[840px]:text-[1.375rem]')}>
              <Magnitude code={code} className="size-2 @max-[350px]:size-1.5 @min-[600px]:size-3 @min-[840px]:size-3.5" />
              {starName}
              <span className="hidden text-[0.75em] font-semibold @min-[600px]:inline">{code}</span>
            </span>
          );
        })}
      </span>

      {/* Bàn nhỏ: vẫn cho thấy cung nào có Tứ Hóa */}
      {transforms.length > 0 && (
        <span className="mt-0.5 flex flex-col text-xs font-bold leading-[1.3] [font-stretch:80%] @min-[600px]:hidden">
          {transforms.map((s) => <span key={s.name} className={ELEMENT_TEXT[s.element]}>{parseStar(s).name}</span>)}
        </span>
      )}

      {/* Mật độ vừa: sao phụ chảy dòng */}
      <span className="hidden flex-col gap-1.5 text-xs font-medium leading-[1.4] @min-[600px]:flex @min-[840px]:hidden">
        {left.length > 0 && <span className="flex flex-wrap gap-x-2">{left.map((s) => <Aux key={s.name} star={s} />)}</span>}
        {right.length > 0 && <span className="flex flex-wrap gap-x-2">{right.map((s) => <Aux key={s.name} star={s} />)}</span>}
      </span>

      {/* Mật độ đủ: cát trái, hung phải */}
      <span className="hidden justify-between gap-1.5 text-[0.8125rem] font-medium leading-[1.36] [font-stretch:90%] @min-[840px]:flex @min-[1020px]:text-sm @min-[1020px]:leading-[1.29]">
        <span className="flex flex-col">{left.map((s) => <Aux key={s.name} star={s} />)}</span>
        <span className="flex flex-col items-end text-right">{right.map((s) => <Aux key={s.name} star={s} />)}</span>
      </span>

      <span className="mt-auto flex items-baseline justify-between gap-1 pt-1.5 text-xs leading-tight whitespace-nowrap @max-[350px]:gap-0 @max-[350px]:![font-stretch:75%] [font-stretch:88%] tabular-nums @min-[600px]:[font-stretch:100%] text-muc-phu @min-[600px]:text-[0.8125rem]">
        <span className={cn(currentDecade && 'bg-muc px-1 font-bold text-men')}>{ageRange(palace)}</span>
        {palace.isThan && <span className="font-bold text-son">Thân</span>}
        <span className="hidden @min-[600px]:inline">{palace.bottomRight}</span>
      </span>
    </button>
  );
};
