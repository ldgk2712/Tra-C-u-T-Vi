import { GRID_POSITION, hourOf } from '../../core/constants';
import { relationsOf } from '../../core/analysis';
import { formatDate } from '../../core/lunar';
import type { Chart } from '../../core/types';

/** Viền sáng quanh chữ để đường tam hợp, xung chiếu không cắt ngang chữ. */
const HALO = Array(6).fill('0 0 3px #fbf8f1').join(', ');

/** Điểm trên viền Thiên Bàn gần nhất với một cung, theo phần trăm của khối giữa. */
function anchor(branch: number): [number, number] {
  const [row, column] = GRID_POSITION[branch];
  const at = (n: number) => (n === 1 ? 0 : n === 4 ? 100 : (n - 1.5) * 50);
  return [at(column), at(row)];
}

export function CenterBlock({ chart, compact, selected }: { chart: Chart; compact: boolean; selected: number | null }) {
  const { info } = chart;
  const { solar, lunar } = info;
  const lines = selected === null ? null : relationsOf(selected);
  const rows: [string, string][] = [
    ['Dương lịch', formatDate(solar)],
    ['Âm lịch', `${lunar.day}/${lunar.month}${lunar.leap ? ' nhuận' : ''}/${lunar.year}`],
    ['Năm', info.yearCanChi], ['Tháng', info.monthCanChi], ['Ngày', info.dayCanChi],
    ['Giờ', `${info.hourCanChi} (${hourOf(info.hour)!.range})`],
    ['Bản Mệnh', info.menh], ['Cục', info.cuc], ['Tương quan', info.cucMenhRelation],
    ['Âm dương', `${info.amDuong}, ${info.amDuongLy.toLowerCase()}`],
    ['Mệnh Chủ', info.menhChu], ['Thân Chủ', info.thanChu],
    ['Năm xem', `${info.viewYear} ${info.viewYearCanChi} · ${info.age} tuổi`],
  ];
  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-hidden px-2 py-3 text-center">
      {lines && selected !== null && (
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden>
          <polygon points={[selected, ...lines.tamHop].map((b) => anchor(b).join(',')).join(' ')} fill="#c9a25e" fillOpacity=".13" stroke="#8a6427" strokeWidth="1" strokeOpacity=".6" vectorEffect="non-scaling-stroke" />
          <line x1={anchor(selected)[0]} y1={anchor(selected)[1]} x2={anchor(lines.xungChieu)[0]} y2={anchor(lines.xungChieu)[1]} stroke="#8e2b23" strokeWidth="1" strokeOpacity=".6" strokeDasharray="6 4" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
      <p className={`relative font-serif font-bold ${compact ? 'line-clamp-2 text-base leading-tight' : 'max-w-full truncate text-2xl'}`} style={{ textShadow: HALO }}>{info.name}</p>
      {compact ? (
        <div className="relative mt-1.5 space-y-0.5 text-[11.5px] leading-snug text-ink-2">
          <p>{formatDate(solar)}</p>
          <p>{info.yearCanChi} · giờ {hourOf(info.hour)!.branch}</p>
          <p className="pt-1 font-medium text-ink">{info.menh}</p>
          <p>{info.cuc}</p>
          <p>{info.amDuong}</p>
          <p className="pt-1">Xem {info.viewYear}</p>
        </div>
      ) : (
        <dl className="relative mt-3 grid grid-cols-[auto_auto] gap-x-4 gap-y-[3px] text-left text-[12.5px] leading-snug" style={{ textShadow: HALO }}>
          {rows.map(([label, value]) => (
            <div key={label} className="contents"><dt className="text-ink-3">{label}</dt><dd className="font-medium">{value}</dd></div>
          ))}
        </dl>
      )}
    </div>
  );
}
