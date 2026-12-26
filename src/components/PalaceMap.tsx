import React from 'react';
import { Check } from 'lucide-react';
import type { Palace } from '../data/mockData';
import { BRANCHES, getRelations, mainStarText, palaceName } from '../lib/chartView';
import { nowMoment, type BirthMoment } from '../lib/sky';
import { cn } from '../lib/utils';
import { RelationLines } from './StarLines';
import { StarMap } from './StarMap';

interface PalaceMapProps {
  /** Không truyền thì chỉ vẽ 12 địa chi, dùng khi chưa có lá số. */
  palaces?: Palace[];
  selectedId?: string | null;
  /** Trạng thái bài luận giải của từng cung. */
  noteOf?: (id: string) => 'done' | 'loading' | undefined;
  onSelect?: (id: string) => void;
  /** Hiện thêm chính tinh, dùng khi bàn đủ rộng. */
  showStars?: boolean;
  className?: string;
  /** Lúc sinh, để vẽ trời sao. Bỏ trống thì lấy lúc này. */
  moment?: BirthMoment;
  /** Nội dung giữa Thiên Bàn. */
  children?: React.ReactNode;
}

/** Bàn 12 cung rút gọn: chỉ tên cung, dùng để chọn bài và làm hình ở màn hình trống. */
export const PalaceMap: React.FC<PalaceMapProps> = ({ palaces, selectedId = null, noteOf, onSelect, showStars, className, moment, children }) => {
  const relations = selectedId ? getRelations(selectedId) : null;
  const cell = 'flex min-w-0 flex-col justify-between p-2 text-left';

  return (
    <div aria-hidden={palaces ? undefined : true} className={cn('@container ghep aspect-[4/3] w-full grid-cols-4 grid-rows-4', className)}>
      {BRANCHES.map(({ id, name: branch, row, col }) => {
        const palace = palaces?.find((p) => p.id === id);
        const style = { gridRow: row, gridColumn: col };
        if (!palace) return <span key={id} style={style} className={cn(cell, 'bg-men p-2.5 text-xl font-bold')}>{branch}</span>;
        const on = id === selectedId;
        const related = !on && !!relations && (relations.xungChieu === id || relations.tamHop.some((t) => t === id));
        const note = noteOf?.(id);
        return (
          <button
            key={id} type="button" style={style} aria-current={on ? 'true' : undefined} onClick={() => onSelect?.(id)}
            aria-label={`Cung ${palaceName(palace)}${note === 'done' ? ', đã có bài' : note === 'loading' ? ', đang viết' : ''}`}
            className={cn(cell, 'min-h-11 transition-colors focus-visible:z-10 focus-visible:-outline-offset-3', on ? 'bg-men text-son shadow-[inset_0_0_0_3px_var(--color-son)]' : related ? 'bg-lien hover:bg-[#e6f1ea]' : 'bg-men hover:bg-white')}
          >
            <span className="text-[0.9375rem] font-bold leading-[1.2] [font-stretch:88%]">{palaceName(palace)}</span>
            {showStars && <span className="mt-0.5 hidden flex-1 text-sm leading-snug text-muc-phu md:block">{mainStarText(palace)}</span>}
            {note === 'done' && <Check size={14} strokeWidth={2.25} className="self-end" aria-hidden="true" />}
            {note === 'loading' && <span className="self-end text-xs text-muc-phu">Đang viết</span>}
          </button>
        );
      })}
      <div className="relative col-span-2 col-start-2 row-span-2 row-start-2 overflow-hidden">
        <StarMap moment={moment ?? nowMoment()} small={!children && !!palaces} className="absolute inset-0">
          {selectedId && <RelationLines key={selectedId} id={selectedId} />}
        </StarMap>
        {children && <div className="nhan-dat absolute inset-x-0 bottom-0 px-3 pb-2 text-center">{children}</div>}
      </div>
    </div>
  );
};
