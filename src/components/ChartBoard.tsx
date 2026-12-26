import React from 'react';
import { BRANCHES, getDecades, getRelations, type ChartData } from '../lib/chartView';
import { PalaceCell, type PalaceRole } from './PalaceCell';
import { ThienBan } from './ThienBan';

interface ChartBoardProps {
  chart: ChartData;
  selectedId: string | null;
  onSelect: (id: string) => void;
  showAnnualStars?: boolean;
  boardRef?: React.Ref<HTMLDivElement>;
}

/** Hai cung liền kề và cạnh chung của chúng, tính trong ô của cung thứ nhất. */
const EDGES = BRANCHES.map((a, i) => {
  const b = BRANCHES[(i + 1) % 12];
  const style: React.CSSProperties = { gridRow: a.row, gridColumn: a.col };
  if (a.row === b.row) {
    Object.assign(style, { justifySelf: b.col > a.col ? 'end' : 'start', alignSelf: a.row === 1 ? 'start' : 'end' });
    return { a, b, style, shift: `translate(${b.col > a.col ? '50%' : '-50%'}, ${a.row === 1 ? '-100%' : '100%'})` };
  }
  Object.assign(style, { alignSelf: b.row > a.row ? 'end' : 'start', justifySelf: 'var(--cho)' });
  return { a, b, style, shift: `translate(0, ${b.row > a.row ? '35%' : '-65%'})` };
});

export const ChartBoard: React.FC<ChartBoardProps> = ({ chart, selectedId, onSelect, showAnnualStars = false, boardRef }) => {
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
    <div ref={boardRef} className="@container w-full">
      <div className="grid w-full [--cho:end] @min-[600px]:[--cho:center] grid-cols-4 grid-rows-[repeat(4,minmax(6.75rem,auto))] gap-px border border-vien bg-vien @min-[600px]:grid-rows-[repeat(4,minmax(11rem,auto))] @min-[840px]:grid-rows-[repeat(4,minmax(12.5rem,auto))]">
        {BRANCHES.map(({ id, row, col }) => {
          const palace = byId.get(id);
          return palace ? (
            <div key={id} style={{ gridRow: row, gridColumn: col }} className="min-w-0">
              <PalaceCell palace={palace} role={roleOf(id)} showAnnualStars={showAnnualStars} currentDecade={id === decadeId} onSelect={onSelect} />
            </div>
          ) : null;
        })}
        <div className="col-span-2 col-start-2 row-span-2 row-start-2 min-w-0">
          <ThienBan info={chart.centralInfo} selectedId={selectedId} />
        </div>
        {EDGES.map(({ a, b, style, shift }) => {
          const p1 = byId.get(a.id);
          const p2 = byId.get(b.id);
          const label = [p1?.isTuan && p2?.isTuan && 'Tuần', p1?.isTriet && p2?.isTriet && 'Triệt'].filter(Boolean).join(' · ');
          return label ? (
            <span key={a.id} style={{ ...style, transform: shift }} className="on-dem pointer-events-none z-10 whitespace-nowrap px-1.5 text-xs font-medium leading-[1.45] @min-[600px]:px-2">
              {label}
            </span>
          ) : null;
        })}
      </div>
    </div>
  );
};
