import React from 'react';
import type { CentralInfo } from '../data/mockData';
import { birthSummary } from '../lib/chartView';
import { birthMoment } from '../lib/sky';
import { cn } from '../lib/utils';
import { RelationLines } from './StarLines';
import { StarMap } from './StarMap';

/** Giữa lá số: trời sao lúc sinh ở trên, người sinh ra đứng dưới đường chân trời. */
export const ThienBan: React.FC<{ info: CentralInfo; selectedId: string | null; still?: boolean }> = ({ info, selectedId, still }) => {
  const birth = birthSummary(info);

  return (
    <div className="relative size-full overflow-hidden">
      <StarMap moment={birthMoment(info)} still={still} className="absolute inset-0">
        {selectedId && <RelationLines key={selectedId} id={selectedId} />}
      </StarMap>
      <div className="nhan-dat absolute inset-x-0 bottom-0 px-2 pb-2 text-center @min-[600px]:px-6 @min-[600px]:pb-4">
        <p className={cn('chu-lon [overflow-wrap:anywhere]', info.name.length > 22 ? 'text-sm @min-[600px]:text-xl @min-[840px]:text-[1.75rem]' : 'text-[1.0625rem] @min-[600px]:text-[1.75rem] @min-[840px]:text-[2.25rem]')}>{info.name}</p>
        <p className="mt-0.5 text-xs font-semibold leading-snug @min-[600px]:mt-1 @min-[600px]:text-sm @min-[840px]:text-[0.9375rem]">
          {`${birth.solar}, giờ ${birth.hourBranch}`}
          <span className="hidden @min-[600px]:inline"><br />{`${info.menh}, ${info.cuc}`}</span>
        </p>
      </div>
    </div>
  );
};
