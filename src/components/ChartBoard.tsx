import React from 'react';
import { BRANCHES, getDecades, getRelations, type ChartData } from '../lib/chartView';
import { cn } from '../lib/utils';
import { PalaceCell, type PalaceRole } from './PalaceCell';
import { ThienBan } from './ThienBan';

interface ChartBoardProps {
  chart: ChartData;
  selectedId: string | null;
  onSelect: (id: string) => void;
  showAnnualStars?: boolean;
  /** Dùng khi xuất ảnh. */
  still?: boolean;
}

/** Hai cung liền kề và cạnh chung của chúng. Nhãn nằm ở đầu cạnh phía Thiên Bàn, nơi không có chữ. */
const EDGES = BRANCHES.map((a, i) => {
  const b = BRANCHES[(i + 1) % 12];
  const style: React.CSSProperties = { gridRow: a.row, gridColumn: a.col };
  if (a.row === b.row) {
    Object.assign(style, { justifySelf: b.col > a.col ? 'end' : 'start', alignSelf: a.row === 1 ? 'end' : 'start' });
    return { a, b, className: '', style: { ...style, transform: `translate(${b.col > a.col ? '50%' : '-50%'}, ${a.row === 1 ? '50%' : '-50%'})` } };
  }
  Object.assign(style, { alignSelf: b.row > a.row ? 'end' : 'start', transform: `translate(0, ${b.row > a.row ? '50%' : '-50%'})` });
  return { a, b, className: 'justify-self-end @min-[600px]:justify-self-center', style };
});

export const ChartBoard: React.FC<ChartBoardProps> = ({ chart, selectedId, onSelect, showAnnualStars = false, still }) => {
  const byId = new Map(chart.palaces.map((p) => [p.id, p]));
  const relations = selectedId ? getRelations(selectedId) : null;
  const decadeId = getDecades(chart).find((d) => d.current)?.palace.id;

  const roleOf = (id: string): PalaceRole => {
    if (!relations) return 'none';
    if (id === selectedId) return 'selected';
    if (relations.tamHop.includes(id as never)) return 'tam-hop';
    return relations.xungChieu === id ? 'xung-chieu' : 'none';
  };

  return (
    <div className="@container w-full">
      <div className="grid w-full grid-cols-4 grid-rows-[repeat(4,minmax(7rem,auto))] gap-0.5 @min-[600px]:grid-rows-[repeat(4,minmax(10.5rem,auto))] @min-[600px]:gap-[3px] @min-[840px]:grid-rows-[repeat(4,minmax(10rem,auto))]">
        {BRANCHES.map(({ id, row, col }) => {
          const palace = byId.get(id);
          return palace ? (
            <div key={id} style={{ gridRow: row, gridColumn: col }} className="min-w-0">
              <PalaceCell palace={palace} role={roleOf(id)} showAnnualStars={showAnnualStars} currentDecade={id === decadeId} onSelect={onSelect} />
            </div>
          ) : null;
        })}
        <div className="col-span-2 col-start-2 row-span-2 row-start-2 min-w-0">
          <ThienBan info={chart.centralInfo} selectedId={selectedId} still={still} />
        </div>
        {EDGES.map(({ a, b, style, className }) => {
          const p1 = byId.get(a.id);
          const p2 = byId.get(b.id);
          const label = [p1?.isTuan && p2?.isTuan && 'Tuần', p1?.isTriet && p2?.isTriet && 'Triệt'].filter(Boolean).join(' · ');
          return label ? (
            <span key={a.id} style={style} className={cn(className, 'on-muc pointer-events-none z-30 whitespace-nowrap px-1 text-xs font-bold leading-[1.45] @min-[600px]:px-2 @min-[600px]:text-[0.8125rem]')}>
              {label}
            </span>
          ) : null;
        })}
      </div>
    </div>
  );
};
