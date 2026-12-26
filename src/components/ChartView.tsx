import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { birthSummary, ELEMENT_NAME, ELEMENT_TEXT, mainStarText, palaceName, STATUS, titleCase, yearCanChi, type ChartData } from '../lib/chartView';
import type { Element } from '../data/mockData';
import { cn } from '../lib/utils';
import { ChartBoard } from './ChartBoard';
import { Magnitude } from './Magnitude';
import { PalaceDetail } from './PalaceDetail';
import { SkyNote } from './SkyNote';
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
  const birth = birthSummary(info);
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
      const url = await toPng(exportRef.current, { pixelRatio: 2, backgroundColor: '#98c0ab' });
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

  const facts = [
    ['Âm lịch', birth.lunar], ['Giờ sinh', `${birth.hour}, giờ ${birth.hourBranch}`], ['Bản mệnh', info.menh], ['Cục', info.cuc],
    ['Mệnh chủ', titleCase(info.menhChu)], ['Thân chủ', titleCase(info.thanChu)],
    ['Âm dương', `${info.amDuong}, ${info.amDuongNghichLy.replace(/^Âm dương /, '')}`], ['Tuổi năm xem', `${info.age} tuổi, ${info.viewYearCanChi}`],
  ];

  return (
    <div className="khung pt-3 max-sm:px-0 md:pt-2">
      <h1 className="sr-only">Lá số của {info.name}</h1>
      <div className="grid gap-[3px] xl:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="min-w-0">
          <ChartBoard chart={chart} selectedId={selectedId} onSelect={pick} showAnnualStars={showAnnual} />

          <div className="mt-[3px] flex flex-wrap items-stretch gap-[3px] text-[0.9375rem]">
            <label className="flex min-h-11 items-center gap-2 bg-men pl-3 font-medium">
              <span className="max-sm:sr-only">Năm xem</span>
              <select value={viewYear} onChange={(e) => onYearChange(parseInt(e.target.value, 10))} className="h-11 bg-men px-1 text-base font-bold text-muc focus-visible:-outline-offset-3">
                {years.map((y) => <option key={y} value={y}>{y} {yearCanChi(y)}</option>)}
              </select>
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-2 bg-men px-3 font-medium hover:bg-white">
              <input type="checkbox" checked={showAnnual} onChange={(e) => setShowAnnual(e.target.checked)} className="size-6 accent-muc" />
              Sao lưu
            </label>
            <button type="button" onClick={download} disabled={exporting} className="min-h-11 flex-1 bg-men px-3 text-left font-medium hover:bg-white focus-visible:-outline-offset-3 sm:flex-none">{exporting ? 'Đang tạo…' : 'Tải ảnh'}</button>
          </div>
          {showAnnual && !hasAnnual && <p className="mt-[3px] bg-men px-3 py-2 text-[0.9375rem]">Chưa có dữ liệu sao lưu cho năm {info.viewYear}. Các sao khác trên lá số không bị ảnh hưởng.</p>}

          {/* Trên tablet, bàn cao hơn màn hình: thanh này đổi theo cung vừa chạm và dính đáy sau lần chạm đầu. */}
          {selected && (
            <div className={cn('on-muc z-20 mt-[3px] hidden items-center gap-4 py-2 pl-4 pr-2 md:max-xl:flex', touched && 'sticky bottom-0')}>
              <p className="min-w-0 flex-1" aria-live="polite"><strong className="text-lg font-bold">{palaceName(selected)}</strong> <span className="text-muc-phu">{mainStarText(selected)}</span></p>
              <Button onClick={() => document.getElementById('chi-tiet-cung')?.scrollIntoView()}>Xem chi tiết</Button>
            </div>
          )}
        </div>

        <PalaceDetail chart={chart} palaceId={selectedId} showAnnualStars={showAnnual} onSelect={onSelect} onRead={onRead} hasReading={hasReading(selectedId)} />
      </div>

      <div className="grid gap-x-10 gap-y-8 pb-10 pt-8 max-sm:px-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section aria-label="Cách đọc bàn">
          <ul className="flex flex-wrap gap-x-5 gap-y-1 font-semibold">
            {Object.entries(STATUS).map(([c, l]) => <li key={c} className="flex items-center gap-1.5"><Magnitude code={c} />{l} ({c})</li>)}
          </ul>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[0.9375rem]">Màu sao theo hành:
            <span className="flex gap-3 bg-men px-2.5 font-bold">{(Object.keys(ELEMENT_NAME) as Element[]).map((e) => <span key={e} className={ELEMENT_TEXT[e]}>{ELEMENT_NAME[e]}</span>)}</span>
          </p>
          <p className="mt-3 max-w-[60ch] text-[0.9375rem]">Nét liền nối tam hợp, nét chấm nối cung xung chiếu. Tuổi nền đen là đại vận hiện tại. Tên sao in nghiêng là sao lưu của năm xem.</p>
          <SkyNote info={info} className="mt-3 max-w-[60ch]" />
        </section>
        <dl className="flex flex-wrap content-start gap-x-6 gap-y-1 text-[1.0625rem]">
          {facts.map(([label, value]) => <div key={label} className="flex flex-wrap gap-x-1.5"><dt>{label}</dt><dd className="font-bold">{value}</dd></div>)}
        </dl>
      </div>

      {exporting && createPortal(
        <div aria-hidden="true" inert className="fixed left-[-9999px] top-0">
          <div ref={exportRef} className="w-[1200px] bg-ngoc p-6">
            <ChartBoard chart={chart} still selectedId={null} onSelect={() => {}} showAnnualStars={showAnnual} />
            <p className="mt-4">{facts.map(([label, value]) => `${label}: ${value}`).join('. ')}.</p>
            <p className="mt-1 font-bold">AstroTuVi, lá số xem năm {info.viewYear}</p>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};
