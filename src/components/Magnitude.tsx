import React from 'react';
import { cn } from '../lib/utils';

/** Độ sáng của sao, vẽ như chú giải cấp sao trên bản đồ thiên văn: Miếu sáng nhất, Hãm chỉ còn vòng rỗng. */
export const Magnitude: React.FC<{ code: string; className?: string }> = ({ code, className }) => (
  <svg viewBox="0 0 14 14" aria-hidden="true" className={cn('size-3.5 shrink-0', className)} fill="currentColor" stroke="currentColor">
    {code === 'M' && <><circle cx="7" cy="7" r="4.3" stroke="none" /><path d="M7 .4v13.2M.4 7h13.2" strokeWidth="1.5" /></>}
    {code === 'V' && <circle cx="7" cy="7" r="5.2" stroke="none" />}
    {code === 'Đ' && <circle cx="7" cy="7" r="3.4" stroke="none" />}
    {code === 'B' && <><circle cx="7" cy="7" r="3.2" fill="none" strokeWidth="1.3" /><path d="M7 3.8a3.2 3.2 0 0 1 0 6.4Z" stroke="none" /></>}
    {code === 'H' && <circle cx="7" cy="7" r="3.2" fill="none" strokeWidth="1.3" />}
  </svg>
);
