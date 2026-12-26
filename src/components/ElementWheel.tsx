import React from 'react';
import type { CentralInfo, Element } from '../data/mockData';
import { ELEMENT_NAME, elementOf } from '../lib/chartView';

/** Vòng tương sinh theo chiều kim đồng hồ; đường chéo là tương khắc. */
const CYCLE: Element[] = ['moc', 'hoa', 'tho', 'kim', 'thuy'];
const R = 74;
const POINTS = CYCLE.map((_, i) => {
  const angle = ((-90 + i * 72) * Math.PI) / 180;
  return [110 + R * Math.cos(angle), 122 + R * Math.sin(angle)];
});

const RELATION_NOTE: Record<string, string> = {
  'Cục sinh Bản Mệnh': 'Hoàn cảnh nâng đỡ bạn, làm việc thường thuận hơn.',
  'Bản Mệnh sinh Cục': 'Bạn thường phải bỏ công sức ra trước cho hoàn cảnh quanh mình.',
  'Cục hòa Bản Mệnh': 'Bạn và hoàn cảnh cùng nhịp, dễ hòa hợp với môi trường.',
  'Cục khắc Bản Mệnh': 'Hoàn cảnh hay thử thách bạn, cần bền bỉ hơn.',
  'Bản Mệnh khắc Cục': 'Bạn phải chủ động chế ngự hoàn cảnh để đi lên.',
};

export const ElementWheel: React.FC<{ info: CentralInfo }> = ({ info }) => {
  const menh = elementOf(info.menh);
  const cuc = elementOf(info.cuc);
  const same = menh === cuc;
  const tag = (e: Element) => (same && e === menh ? 'Mệnh, Cục' : e === menh ? 'Bản mệnh' : e === cuc ? 'Cục' : '');
  const shorten = (a: number[], b: number[], gap: number) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [ux, uy] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
    return { x1: a[0] + ux * gap, y1: a[1] + uy * gap, x2: b[0] - ux * (gap + 3), y2: b[1] - uy * (gap + 3) };
  };

  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-center lg:flex-col lg:items-start xl:flex-row xl:items-center">
      <svg viewBox="0 0 220 230" className="w-full max-w-60 shrink-0 self-center" role="img" aria-label={`Vòng ngũ hành. Bản mệnh ${info.menh}, ${info.cuc}. ${info.cucMenhRelation}.`}>
        <defs>
          <marker id="arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 8 4 0 8Z" fill="var(--color-vien)" /></marker>
        </defs>
        {CYCLE.map((e, i) => (
          <React.Fragment key={e}>
            <line {...shorten(POINTS[i], POINTS[(i + 1) % 5], 24)} stroke="var(--color-vien)" strokeWidth="1.5" markerEnd="url(#arrow)" />
            <line {...shorten(POINTS[i], POINTS[(i + 2) % 5], 24)} stroke="var(--color-ke)" strokeWidth="1" strokeDasharray="3 4" />
          </React.Fragment>
        ))}
        {CYCLE.map((e, i) => {
          const [x, y] = POINTS[i];
          const on = !!tag(e);
          return (
            <g key={e}>
              <circle cx={x} cy={y} r="21" fill={on ? `var(--color-${e})` : 'var(--color-mat)'} stroke={`var(--color-${e})`} strokeWidth="1.5" />
              <text x={x} y={y + 5} textAnchor="middle" fontSize="14" fontWeight="600" fill={on ? '#fff' : `var(--color-${e})`}>{ELEMENT_NAME[e]}</text>
              {on && <text x={x} y={y + (i === 2 || i === 3 ? 36 : -28)} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--color-muc)">{tag(e)}</text>}
            </g>
          );
        })}
      </svg>
      <div className="text-sm">
        <p className="font-serif text-[1.375rem] font-bold leading-tight">{info.cucMenhRelation.replace(/^Bản Mệnh/, 'Bản mệnh').replace(/ Bản Mệnh$/, ' bản mệnh') || 'Chưa xác định quan hệ Cục và Mệnh'}</p>
        <p className="mt-1.5">{RELATION_NOTE[info.cucMenhRelation]}</p>
        <p className="mt-2 text-muc-phu">Bản mệnh {info.menh}, {info.cuc}. Mũi tên liền là tương sinh, nét đứt là tương khắc.</p>
      </div>
    </div>
  );
};
