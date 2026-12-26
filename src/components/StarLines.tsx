import React from 'react';
import { ANCHORS, getRelations } from '../lib/chartView';

const svg = { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': true } as const;

const line = (a: string, b: string) => {
  const [x1, y1] = ANCHORS[a];
  const [x2, y2] = ANCHORS[b];
  return { x1, y1, x2, y2 };
};

/** 12 tia nối tâm Thiên Bàn với 12 cung. `litId` là tia được thắp sáng. */
export const Rays: React.FC<{ litId?: string; className?: string }> = ({ litId, className = '' }) => (
  <svg {...svg} className={`pointer-events-none absolute inset-0 size-full ${className}`}>
    {Object.entries(ANCHORS).map(([id, [x, y]]) => (
      <line
        key={id} x1="50" y1="50" x2={x} y2={y} vectorEffect="non-scaling-stroke"
        stroke={id === litId ? 'var(--color-tia)' : 'var(--color-dem-vien)'} strokeOpacity={id === litId ? 1 : 0.28} strokeWidth={id === litId ? 2 : 1}
      />
    ))}
  </svg>
);

/** Tam hợp vẽ liền, xung chiếu vẽ đứt, tỏa ra từ cung đang chọn. */
export const RelationLines: React.FC<{ id: string }> = ({ id }) => {
  const { tamHop, xungChieu } = getRelations(id);
  return (
    <svg
      {...svg} className="tia pointer-events-none absolute inset-0 size-full" stroke="var(--color-tia)" fill="none"
      style={{ '--x': `${ANCHORS[id][0]}%`, '--y': `${ANCHORS[id][1]}%` } as React.CSSProperties}
    >
      <polygon points={[id, ...tamHop].map((p) => ANCHORS[p].join(',')).join(' ')} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      <line {...line(id, xungChieu)} strokeWidth="2" strokeDasharray="3 6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};
