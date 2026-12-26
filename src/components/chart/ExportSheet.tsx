import { forwardRef } from 'react';
import type { Chart } from '../../core/types';
import { LogoMark } from '../Logo';
import { ChartGrid } from './ChartGrid';

/** Bản in khổ cố định, dùng chung cho ảnh PNG và PDF. Chiều cao tự giãn nên không sao nào bị cắt. */
export const ExportSheet = forwardRef<HTMLDivElement, { chart: Chart; showAnnual: boolean }>(function ExportSheet({ chart, showAnnual }, ref) {
  return (
    <div ref={ref} style={{ width: 1240 }} className="bg-paper p-8 text-ink">
      <div className="mb-4 flex items-end justify-between">
        <p className="flex items-center gap-2 font-serif text-xl font-semibold"><span className="text-bronze"><LogoMark size={26} /></span>AstroTuVi</p>
        <p className="font-serif text-xl">Lá số Tử Vi · năm xem {chart.info.viewYear}</p>
      </div>
      <ChartGrid chart={chart} density="full" showAnnual={showAnnual} />
      <p className="mt-3 text-[12px] text-ink-3">
        M miếu · V vượng · Đ đắc · B bình · H hãm. Cuối mỗi cung: Đại Vận (tuổi âm), vòng Tràng Sinh, chi năm Tiểu Hạn. Nội dung tham khảo theo tín ngưỡng Tử Vi.
      </p>
    </div>
  );
});
