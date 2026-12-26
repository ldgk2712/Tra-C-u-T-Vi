import React, { useState } from 'react';
import { ageRange, mainStarText, palaceName, type Decade } from '../lib/chartView';
import { cn } from '../lib/utils';
import { Button } from './ui/Button';

interface LifeLineProps {
  decades: Decade[];
  age: number;
  onOpen: (id: string) => void;
}

/** Đời người chia 12 chặng mười năm. Chặng đang đi nở ra, vạch đứng chỉ đúng tuổi. */
export const LifeLine: React.FC<LifeLineProps> = ({ decades, age, onOpen }) => {
  const [all, setAll] = useState(false);
  const now = decades.findIndex((d) => d.current);
  const from = Math.max(0, now - 1);

  return (
    <>
      <ol className="flex flex-col gap-[3px] lg:flex-row">
        {decades.map((d, i) => {
          const near = i >= from && i < from + 3;
          return (
            <li key={d.palace.id} aria-current={d.current ? 'step' : undefined} className={cn('min-w-0 lg:flex-1', d.current && 'lg:flex-[3.2]', !all && !near && 'max-lg:hidden')}>
              <button
                type="button" onClick={() => onOpen(d.palace.id)}
                aria-label={`Đại vận ${ageRange(d.palace)} tuổi, cung ${palaceName(d.palace)}, ${mainStarText(d.palace)}${d.current ? `, bạn đang ${age} tuổi` : ''}`}
                className={cn(
                  'relative flex size-full min-h-14 items-center justify-between gap-3 px-3 py-2 text-left transition-colors focus-visible:z-10 focus-visible:-outline-offset-3 lg:min-h-44 lg:flex-col lg:items-start lg:justify-start lg:gap-0.5 lg:px-2.5 lg:py-3',
                  d.current ? 'on-muc max-lg:min-h-32 max-lg:items-start lg:px-4' : d.past ? 'bg-ngoc-dam hover:bg-lien' : 'bg-men hover:bg-white',
                )}
              >
                <span className="relative font-bold tabular-nums">{ageRange(d.palace)}</span>
                <span className={cn('relative text-[0.9375rem] leading-snug', d.current && 'font-semibold max-lg:self-end')}>{palaceName(d.palace)}</span>
                {d.current && (
                  <>
                    <span aria-hidden="true" className="absolute inset-y-0 w-[3px] bg-tia max-lg:hidden" style={{ left: `${(age - d.start + 0.5) * 10}%` }} />
                    <span aria-hidden="true" className="chu-lon absolute bottom-3 left-3 text-[4.5rem] leading-none text-tia lg:hidden">{age}</span>
                    <span aria-hidden="true" className="chu-lon absolute bottom-2 text-[4.5rem] leading-none text-tia max-lg:hidden" style={age - d.start > 4 ? { right: `${(9.5 - age + d.start) * 10 + 3}%` } : { left: `${(age - d.start + 0.5) * 10 + 4}%` }}>{age}</span>
                  </>
                )}
              </button>
            </li>
          );
        })}
      </ol>
      {!all && <Button variant="text" className="mt-2 lg:hidden" onClick={() => setAll(true)}>Xem đủ 12 đại vận</Button>}
    </>
  );
};
