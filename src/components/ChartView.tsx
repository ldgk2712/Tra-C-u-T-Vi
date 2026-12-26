import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download } from 'lucide-react';
import { ELEMENT_NAME, ELEMENT_TEXT, mainStarText, palaceName, STATUS, yearCanChi, type ChartData } from '../lib/chartView';
import type { Element } from '../data/mockData';
import { cn } from '../lib/utils';
import { ChartBoard } from './ChartBoard';
import { PalaceDetail } from './PalaceDetail';
import { Button } from './ui/Button';
import { useToast } from './ui/Toast';

interface ChartViewProps {
  chart: ChartData;
  selectedId: string;
  onSelect: (id: string) => void;
  onYearChange: (year: number) => void;
  onRead: (id: string) => void;
  hasReading: (id: string) => boolean;
}

export const ChartView: React.FC<ChartViewProps> = ({ chart, selectedId, onSelect, onYearChange, onRead, hasReading }) => {
  const [showAnnual, setShowAnnual] = useState(true);
  const [touched, setTouched] = useState(false);
  const [exporting, setExporting] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const toast = useToast();
  const { centralInfo: info, palaces } = chart;
  const viewYear = parseInt(info.viewYear, 10);

  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 13 }, (_, i) => thisYear - 2 + i);
  if (!years.includes(viewYear)) years.push(viewYear);
  years.sort((a, b) => a - b);

  const selected = palaces.find((p) => p.id === selectedId);
  const pick = (id: string) => { setTouched(true); onSelect(id); };
  const hasAnnual = palaces.some((p) => p.annualStars?.length);

  // Luôn xuất bản đầy đủ rộng 1200px, kể cả khi đang xem trên điện thoại.
  const download = async () => {
    setExporting(true);
    try {
      const { toPng } = await import('html-to-image');
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (!exportRef.current) throw new Error('missing export node');
      const url = await toPng(exportRef.current, { pixelRatio: 2, backgroundColor: '#e9eff0' });
      const link = document.createElement('a');
      link.download = `laso_${info.name}.png`;
      link.href = url;
      link.click();
      toast('Đã tải ảnh lá số.');
    } catch (error) {
      console.error('Failed to download chart', error);
      toast('Chưa tạo được ảnh lá số. Hãy thử lại.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="khung pb-20 pt-5 md:pt-8">
      <h1 className="sr-only">Lá số của {info.name}</h1>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem] xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-10">
        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-1 sm:gap-x-5">
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <span className="max-sm:sr-only">Năm xem</span>
              <select value={viewYear} onChange={(e) => onYearChange(parseInt(e.target.value, 10))} className="h-10 rounded-[4px] border border-vien bg-mat px-2 text-sm font-semibold text-muc">
                {years.map((y) => <option key={y} value={y}>{y} {yearCanChi(y)}</option>)}
              </select>
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" checked={showAnnual} onChange={(e) => setShowAnnual(e.target.checked)} className="size-5 accent-tim" />
              <span>Sao lưu</span>
            </label>
            <Button variant="text" onClick={download} disabled={exporting} className="ml-auto">
              <Download size={17} strokeWidth={1.75} aria-hidden="true" /><span>{exporting ? 'Đang tạo…' : 'Tải ảnh'}</span>
            </Button>
          </div>
          {showAnnual && !hasAnnual && <p className="mb-3 bg-tim-nhat px-3 py-2 text-sm">Chưa có dữ liệu sao lưu cho năm {info.viewYear}. Các sao khác trên lá số không bị ảnh hưởng.</p>}

          <ChartBoard chart={chart} selectedId={selectedId} onSelect={pick} showAnnualStars={showAnnual} />

          {/* Trên mobile, phần chi tiết nằm dưới bàn: thanh này đổi theo cung vừa chạm và dính đáy sau lần chạm đầu. */}
          {selected && (
            <div className={cn('on-tim z-20 mt-4 flex items-center gap-3 py-2 pl-4 pr-2 lg:hidden', touched && 'max-md:sticky max-md:bottom-[calc(4.0625rem+env(safe-area-inset-bottom))]')}>
              <p className="min-w-0 flex-1 text-sm leading-snug" aria-live="polite">
                <span className="block font-serif text-lg font-bold leading-tight">{palaceName(selected)}</span>
                <span className="block text-muc-phu">{mainStarText(selected)}</span>
              </p>
              <Button variant="light" className="px-4" onClick={() => document.getElementById('chi-tiet-cung')?.scrollIntoView()}>Xem chi tiết</Button>
            </div>
          )}

          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-1 text-xs text-muc-phu">
            <p>
              Màu sao theo hành:{' '}
              {(Object.keys(ELEMENT_NAME) as Element[]).map((e, i) => <React.Fragment key={e}>{i > 0 && ', '}<span className={cn('font-semibold', ELEMENT_TEXT[e])}>{ELEMENT_NAME[e]}</span></React.Fragment>)}
            </p>
            <p>{Object.entries(STATUS).map(([c, l]) => `${c} ${l}`).join(', ')}</p>
            <p>Số gạch chân là đại vận hiện tại</p>
          </div>
        </div>

        <PalaceDetail chart={chart} palaceId={selectedId} showAnnualStars={showAnnual} onSelect={onSelect} onRead={onRead} hasReading={hasReading(selectedId)} />
      </div>

      {exporting && createPortal(
        <div aria-hidden="true" inert className="fixed left-[-9999px] top-0">
          <div ref={exportRef} className="w-[1200px] bg-nen px-6 pb-6 pt-8">
            <ChartBoard chart={chart} selectedId={null} onSelect={() => {}} showAnnualStars={showAnnual} />
            <p className="mt-5 text-sm text-muc-phu">AstroTuVi, lá số xem năm {info.viewYear}</p>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};
