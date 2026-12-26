import React, { useMemo } from 'react';
import { SKY_LINES, SKY_STARS } from '../data/sky';
import { HORIZON, project, siderealAngle, type BirthMoment } from '../lib/sky';
import { cn } from '../lib/utils';

const WALLS = [32, 33];
const DIPPER = 39;

const path = (segments: [number, number][][]) =>
  segments.map((s) => `M${s.map(([ra, dec]) => project(ra, dec).map((v) => v.toFixed(1)).join(' ')).join('L')}`).join('');

const LINES = SKY_LINES.map(([id, segments]) => ({ id, d: path(segments) }));
const FAINT = LINES.filter((l) => !WALLS.includes(l.id) && l.id !== DIPPER).map((l) => l.d).join('');
const STARS = SKY_STARS.map(([ra, dec, mag]) => {
  const [x, y] = project(ra, dec);
  return { x: +x.toFixed(1), y: +y.toFixed(1), mag };
});

/** Tên Hán Việt của các chòm sao, xếp theo thứ tự ưu tiên khi thiếu chỗ. */
const LABELS: [string, number, number][] = [
  ['Tử Vi Viên', 0, 87.5], ['Bắc Đẩu', 186, 53], ['Hoa Cái', 23, 68], ['Thiên Trù', 294, 65], ['Câu Trận', 317, 80],
  ['Văn Xương', 142, 52], ['Các Đạo', 24, 55], ['Thiên Bổng', 266, 49], ['Lục Giáp', 98, 77], ['Thiên Câu', 327, 60], ['Bắc Cực', 211, 74],
];

interface StarMapProps {
  moment: BirthMoment;
  /** Bản nhỏ chỉ vẽ sao sáng và hai bức tường. */
  small?: boolean;
  /** Khung thấp và rộng, dùng trên form. */
  flat?: boolean;
  /** Ảnh tải về không đọc được container query, nên chỉ vẽ nhãn cỡ lớn. */
  still?: boolean;
  className?: string;
  /** Lớp vẽ nằm giữa sao và nhãn, ví dụ đường tam hợp. */
  children?: React.ReactNode;
}

/** Bầu trời thật quanh thiên cực Bắc lúc sinh. Sao xoay theo giờ, chân trời đứng yên. */
export const StarMap: React.FC<StarMapProps> = ({ moment, small, flat, still, className, children }) => {
  const { year, month, day, hour } = moment;
  const angle = siderealAngle(moment);
  const labels = useMemo(() => {
    const sidereal = siderealAngle({ year, month, day, hour });
    const place = (minX: number, minY: number, edge: number) => {
      const placed: { name: string; x: number; y: number }[] = [];
      for (const [name, ra, dec] of LABELS) {
        const [x, y] = project(ra, dec, sidereal);
        if (Math.abs(x) > edge || y < (flat ? -14 : -29) || y > 20) continue;
        if (placed.some((p) => Math.abs(p.x - x) < minX && Math.abs(p.y - y) < minY)) continue;
        placed.push({ name, x, y });
      }
      return placed;
    };
    return { wide: place(19, 6, 40), narrow: place(40, 12, 30).slice(0, 2) };
  }, [year, month, day, hour, flat]);

  const frame = { viewBox: flat ? '-50 -19 100 50' : '-50 -37 100 90', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': true, className: 'absolute inset-0 size-full' } as const;

  return (
    <div className={cn('relative overflow-hidden bg-muc', className)}>
      <svg {...frame}>
        <g className="xoay" style={{ transform: `rotate(${-angle}deg)` }} fill="none" stroke="var(--color-men)" strokeLinejoin="round" strokeLinecap="round">
          {!small && <path d={FAINT} strokeWidth="0.22" opacity="0.5" />}
          {LINES.filter((l) => l.id === DIPPER).map((l) => <path key={l.id} d={l.d} strokeWidth={small ? 1.2 : 0.45} />)}
          {LINES.filter((l) => WALLS.includes(l.id)).map((l) => <path key={l.id} d={l.d} strokeWidth={small ? 2.4 : 0.9} />)}
          <g fill="var(--color-men)" stroke="none">
            {STARS.filter((s) => !small || s.mag < 3.3).map((s, i) => (
              <circle key={i} cx={s.x} cy={s.y} r={(small ? 1.9 : 1) * Math.max(0.2, 1.35 - 0.23 * s.mag)} />
            ))}
          </g>
        </g>
        <path d={HORIZON} fill="var(--color-ngoc)" />
      </svg>
      {children}
      {!small && (
        <svg {...frame}>
          {/* Phần đường nối nằm dưới chân trời chỉ còn mờ, để tên người luôn đọc được. */}
          {children && <path d={HORIZON} fill="var(--color-ngoc)" opacity="0.78" />}
          {(still ? ['wide'] as const : ['wide', 'narrow'] as const).map((size) => (
            <g key={size} className={`ten-sao ten-sao-${size}`} fontSize="2.6" fontWeight="600" textAnchor="middle" fill="var(--color-men)" stroke="var(--color-muc)" strokeWidth="0.9" paintOrder="stroke">
              {labels[size].map((l) => <text key={l.name} x={l.x} y={l.y}>{l.name}</text>)}
            </g>
          ))}
        </svg>
      )}
    </div>
  );
};
