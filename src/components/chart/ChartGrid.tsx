import type { ReactNode } from 'react';
import { GRID_POSITION, HOA_NAMES } from '../../core/constants';
import { canChiOf, currentDaiVan, relationsOf, tieuHanPalace } from '../../core/analysis';
import type { Chart, Palace, Star } from '../../core/types';
import { CenterBlock } from './CenterBlock';
import { ELEMENT_TEXT, StarName } from './StarName';

export type Density = 'compact' | 'full';

interface Props {
  chart: Chart;
  density: Density;
  showAnnual: boolean;
  selected?: number | null;
  onSelect?: (branch: number) => void;
}

const isHoa = (s: Star) => (HOA_NAMES as readonly string[]).includes(s.name);
const HOA_STYLE: Record<string, string> = {
  'Hóa Lộc': 'bg-moc text-white', 'Hóa Quyền': 'bg-tho text-white', 'Hóa Khoa': 'bg-thuy text-white', 'Hóa Kỵ': 'bg-ink text-white',
};

/** Tuần và Triệt nằm trên đường biên giữa hai cung liền kề. */
function voidLabel(chart: Chart, p: Palace): { text: string; style: string } | null {
  const next = chart.palaces[(p.branch + 1) % 12];
  // Mỗi cặp Tuần/Triệt bắt đầu ở một cung dương (chi chẵn).
  if (p.branch % 2) return null;
  const text = [p.isTuan && next.isTuan && 'Tuần', p.isTriet && next.isTriet && 'Triệt'].filter(Boolean).join(' · ');
  if (!text) return null;
  const [r1, c1] = GRID_POSITION[p.branch];
  const [r2, c2] = GRID_POSITION[next.branch];
  // Trên cạnh ngang, nhãn ngồi ở mép ngoài của lá số để không che tên sao.
  if (c2 > c1) return { text, style: `left-full -translate-x-1/2 ${r1 === 1 ? 'top-0 -translate-y-1/2' : 'bottom-0 translate-y-1/2'}` };
  if (c2 < c1) return { text, style: `left-0 -translate-x-1/2 ${r1 === 1 ? 'top-0 -translate-y-1/2' : 'bottom-0 translate-y-1/2'}` };
  // Trên cạnh dọc, nhãn nằm trong góc Thiên Bàn, sát đường biên, để không che chân cung.
  const side = c1 === 1 ? 'left-full' : 'right-full';
  const atBottom = r2 > r1;
  // Hàng 1-2 thì góc Thiên Bàn ở dưới đường biên; hàng 3-4 thì ở trên.
  const below = Math.min(r1, r2) === 1;
  const edge = atBottom ? (below ? 'top-full' : 'bottom-0') : (below ? 'top-0' : 'bottom-full');
  return { text, style: `${side} ${edge}` };
}

export function ChartGrid({ chart, density, showAnnual, selected = null, onSelect }: Props) {
  const relations = selected === null ? null : relationsOf(selected);
  const tieuHan = tieuHanPalace(chart).branch;
  const daiVan = currentDaiVan(chart)?.palace.branch ?? null;
  const full = density === 'full';

  return (
    <div
      className={`chart-grid grid grid-cols-4 border border-ink bg-ink gap-px`}
      style={{ gridTemplateRows: full ? 'repeat(4, minmax(11.5rem, auto))' : 'repeat(4, minmax(6.75rem, auto))' }}
    >
      {chart.palaces.map((p) => {
        const [row, column] = GRID_POSITION[p.branch];
        const relation: ReactNode = relations && (relations.xungChieu === p.branch ? 'Xung chiếu' : relations.tamHop.includes(p.branch) ? 'Tam hợp' : null);
        const isSelected = selected === p.branch;
        const mark = voidLabel(chart, p);
        const surface = isSelected ? 'bg-[#f8e9dd]' : relation ? 'bg-[#f7eed7]' : 'bg-sheet';
        const Cell = onSelect ? 'button' : 'div';
        const stars = p.mainStars.map((s) => s.name).join(', ') || 'Vô Chính Diệu';
        return (
          <Cell
            key={p.id}
            {...(onSelect ? { type: 'button' as const, onClick: () => onSelect(p.branch), 'aria-pressed': isSelected, 'aria-label': `Cung ${p.name}, ${canChiOf(p)}. ${stars}.` } : {})}
            style={{ gridRow: row, gridColumn: column }}
            className={`relative flex min-w-0 flex-col text-left ${surface} ${mark ? 'z-10' : ''} ${isSelected ? 'z-5 outline-2 outline-seal' : ''} ${onSelect ? 'hover:bg-[#f9f1e0]' : ''}`}
          >
            {mark && (
              <span className={`absolute z-10 whitespace-nowrap bg-ink font-medium text-paper ${full ? 'px-1.5 py-px text-[11px]' : 'px-1 text-[9px]'} ${mark.style}`}>{mark.text}</span>
            )}
            {full
              ? <FullCell p={p} showAnnual={showAnnual} relation={relation} isTieuHan={p.branch === tieuHan} isDaiVan={p.branch === daiVan} />
              : <CompactCell p={p} relation={relation} isDaiVan={p.branch === daiVan} />}
          </Cell>
        );
      })}
      <div className="col-start-2 col-end-4 row-start-2 row-end-4 min-w-0 bg-paper">
        <CenterBlock chart={chart} compact={!full} selected={selected} />
      </div>
    </div>
  );
}

function FullCell({ p, showAnnual, relation, isTieuHan, isDaiVan }: { p: Palace; showAnnual: boolean; relation: ReactNode; isTieuHan: boolean; isDaiVan: boolean }) {
  const hoa = [...p.goodStars, ...p.badStars].filter(isHoa);
  const minor = (stars: Star[]) => stars.filter((s) => !isHoa(s));
  return (
    <>
      <span className={`flex items-baseline justify-between gap-1 px-2 pt-2.5 text-[11px] text-ink-3`}>
        <span>{canChiOf(p)}</span>
        {relation && <span className="font-medium text-bronze">{relation}</span>}
      </span>
      <span className="flex flex-wrap items-center justify-center gap-1 px-2">
        <span className={`text-[13px] font-semibold uppercase tracking-wide ${p.name === 'Mệnh' ? 'bg-seal px-2 text-white' : ''}`}>{p.name}</span>
        {p.isThan && <span className="border border-seal px-1 text-[11px] font-medium leading-4 text-seal">Thân</span>}
      </span>
      <span className="mt-1 flex min-h-11 flex-col items-center justify-center px-1 text-center font-serif text-[17px] font-bold leading-[1.3]">
        {p.mainStars.length ? p.mainStars.map((s) => <StarName key={s.name} star={s} />) : <span className="text-[13px] font-medium text-ink-3">Vô Chính Diệu</span>}
      </span>
      {hoa.length > 0 && (
        <span className="mt-1 flex flex-wrap justify-center gap-1 px-1">
          {hoa.map((s) => <span key={s.name} className={`px-1.5 text-[11px] font-medium leading-[1.1rem] ${HOA_STYLE[s.name]}`}>{s.name}</span>)}
        </span>
      )}
      <span className="mt-1.5 flex flex-1 justify-between gap-x-1 px-2 pb-1.5 text-[11.5px] leading-[1.42]">
        <span className="flex min-w-0 flex-col whitespace-nowrap">{minor(p.goodStars).map((s) => <StarName key={s.name} star={s} />)}</span>
        <span className="flex min-w-0 flex-col whitespace-nowrap text-right">{minor(p.badStars).map((s) => <StarName key={s.name} star={s} />)}</span>
      </span>
      {showAnnual && p.annualStars.length > 0 && (
        <span className="flex flex-wrap gap-x-2 border-t border-dashed border-line-strong px-2 py-1 text-[11.5px] font-medium italic leading-[1.42]">
          {p.annualStars.map((s) => <span key={s.name} className={ELEMENT_TEXT[s.element]}>{s.name}</span>)}
        </span>
      )}
      <span className="flex items-center justify-between gap-1 border-t border-line px-2 py-1 text-[11px] text-ink-2 tabular-nums">
        <span className={isDaiVan ? 'bg-ink px-1 font-medium text-paper' : ''} title="Đại Vận, tuổi âm">{p.daiVanStart}–{p.daiVanStart + 9}</span>
        <span>{p.trangSinh}</span>
        <span className={isTieuHan ? 'bg-bronze px-1 font-medium text-white' : ''} title="Tiểu Hạn các năm">{p.tieuHan}</span>
      </span>
    </>
  );
}

function CompactCell({ p, relation, isDaiVan }: { p: Palace; relation: ReactNode; isDaiVan: boolean }) {
  const hoa = [...p.goodStars, ...p.badStars].filter(isHoa);
  return (
    <span className="flex h-full flex-col items-center px-0.5 pb-1 pt-2 text-center">
      <span className={`text-[11px] font-semibold leading-tight ${p.name === 'Mệnh' ? 'bg-seal px-1.5 text-white' : ''}`}>{p.name}{p.isThan && <span className="text-seal"> ·Thân</span>}</span>
      <span className="my-auto flex flex-col py-1 font-serif text-[12.5px] font-bold leading-[1.25]">
        {p.mainStars.length ? p.mainStars.map((s) => <span key={s.name} className={ELEMENT_TEXT[s.element]}>{s.name}</span>) : <span className="text-[11px] font-medium text-ink-3">Vô Chính Diệu</span>}
      </span>
      {hoa.length > 0 && (
        <span className="mb-0.5 flex flex-wrap justify-center gap-0.5">
          {hoa.map((s) => <span key={s.name} className={`px-1 text-[10px] font-medium leading-3.5 ${HOA_STYLE[s.name]}`}>{s.name.slice(4)}</span>)}
        </span>
      )}
      <span className={`text-[10.5px] tabular-nums ${isDaiVan ? 'bg-ink px-1 text-paper' : 'text-ink-3'}`}>{relation ?? `${p.daiVanStart}–${p.daiVanStart + 9}`}</span>
    </span>
  );
}
