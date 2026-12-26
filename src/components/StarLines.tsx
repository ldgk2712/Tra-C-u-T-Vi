import React from 'react';
import { ANCHORS, getRelations } from '../lib/chartView';

/** Tam hợp vẽ liền, xung chiếu vẽ chấm, tỏa ra từ cung đang chọn. */
export const RelationLines: React.FC<{ id: string }> = ({ id }) => {
  const { tamHop, xungChieu } = getRelations(id);
  const [x1, y1] = ANCHORS[id];
  const [x2, y2] = ANCHORS[xungChieu];
  return (
    <svg
      viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"
      className="tia pointer-events-none absolute inset-0 size-full" stroke="var(--color-duong)" fill="none"
      style={{ '--x': `${x1}%`, '--y': `${y1}%` } as React.CSSProperties}
    >
      <polygon points={[id, ...tamHop].map((p) => ANCHORS[p].join(',')).join(' ')} strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="2.5" strokeDasharray="0.1 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
};
