import React from 'react';
import type { CentralInfo } from '../data/mockData';
import { birthMoment } from '../lib/sky';
import { cn } from '../lib/utils';

/** Nói đúng những gì bản đồ sao vẽ và giả định của nó. */
export const SkyNote: React.FC<{ info: CentralInfo; className?: string }> = ({ info, className }) => {
  const { day, month, year, hour } = birthMoment(info);
  return (
    <p className={cn('max-w-[78ch] text-[0.9375rem]', className)}>
      Ở giữa lá số là vị trí các sao quanh thiên cực Bắc lúc {hour} giờ ngày {day}/{month}/{year}, tính theo Hà Nội vì lá số không hỏi nơi sinh.
      {hour >= 6 && hour < 18 && ' Lúc đó là ban ngày nên mắt thường không thấy.'} Hai dãy đậm là hai bức tường của Tử Vi Viên. Hình này không ảnh hưởng đến cách an sao.
    </p>
  );
};
