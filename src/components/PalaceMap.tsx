import React from 'react';
import { Check } from 'lucide-react';
import type { Palace } from '../data/mockData';
import { BRANCHES, getRelations, mainStarText, palaceName } from '../lib/chartView';
import { cn } from '../lib/utils';
import { Rays, RelationLines } from './StarLines';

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
  /** Nội dung giữa Thiên Bàn. */
  children?: React.ReactNode;
}

/** Bàn 12 cung rút gọn: chỉ tên cung, dùng để chọn bài và làm hình ở màn hình trống. */
export const PalaceMap: React.FC<PalaceMapProps> = ({ palaces, selectedId = null, noteOf, onSelect, showStars, className, children }) => {
  const relations = selectedId ? getRelations(selectedId) : null;
  const cell = 'flex min-w-0 flex-col justify-between p-1.5 text-left';

  return (
    <div aria-hidden={palaces ? undefined : true} className={cn('grid aspect-[4/3] w-full grid-cols-4 grid-rows-4 gap-px border border-vien bg-vien', className)}>
      {BRANCHES.map(({ id, name: branch, row, col }) => {
        const palace = palaces?.find((p) => p.id === id);
        const style = { gridRow: row, gridColumn: col };
        if (!palace) return <span key={id} style={style} className={cn(cell, 'bg-mat p-2.5 font-serif text-lg font-bold text-muc-phu')}>{branch}</span>;
        const on = id === selectedId;
        const related = !on && !!relations && (relations.xungChieu === id || relations.tamHop.some((t) => t === id));
        const note = noteOf?.(id);
        return (
          <button
            key={id} type="button" style={style} aria-current={on ? 'true' : undefined} onClick={() => onSelect?.(id)}
            aria-label={`Cung ${palaceName(palace)}${note === 'done' ? ', đã có bài' : note === 'loading' ? ', đang viết' : ''}`}
            className={cn(cell, 'min-h-11 transition-colors focus-visible:z-10 focus-visible:-outline-offset-3', on ? 'on-tim focus-visible:outline-white' : related ? 'bg-tim-nhat hover:bg-[#ecdfee]' : 'bg-mat hover:bg-[#f0ebf2]')}
          >
            <span className="font-serif text-[0.9375rem] font-bold leading-[1.15]">{palaceName(palace)}</span>
            {showStars && <span className="mt-0.5 hidden flex-1 text-xs leading-snug text-muc-phu md:block">{mainStarText(palace)}</span>}
            {note === 'done' && <Check size={14} strokeWidth={2.25} className="self-end" aria-hidden="true" />}
            {note === 'loading' && <span className="self-end text-xs text-muc-phu">Đang viết</span>}
          </button>
        );
      })}
      <div className="on-dem relative col-span-2 col-start-2 row-span-2 row-start-2 overflow-hidden">
        <Rays />
        {selectedId && <RelationLines key={selectedId} id={selectedId} />}
        {children && <div className="relative grid size-full place-items-center p-3 text-center">{children}</div>}
      </div>
    </div>
  );
};
