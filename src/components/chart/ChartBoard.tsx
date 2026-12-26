import { Download, Minus, Plus, Printer } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal, flushSync } from 'react-dom';
import { useToast } from '../../contexts/ToastContext';
import type { Chart } from '../../core/types';
import { useMedia } from '../../lib/useMedia';
import { Dialog } from '../ui/Dialog';
import { ChartGrid, type Density } from './ChartGrid';
import { ExportSheet } from './ExportSheet';
import { PalaceDetail } from './PalaceDetail';

const FULL_WIDTH = 920;
/** Vùng in được của A4 ngang với lề 6 mm, tính bằng px CSS, chừa một chút sai số. */
const PRINT = { width: 1070, height: 735 };
const ZOOMS = [0.5, 0.65, 0.8, 1, 1.25];

export function ChartBoard({ chart, base, query }: { chart: Chart; base: string; query: string }) {
  const toast = useToast();
  const wide = useMedia('(min-width: 64rem)');
  const roomy = useMedia('(min-width: 48rem)');
  const [density, setDensity] = useState<Density | null>(null);
  const [zoom, setZoom] = useState(3);
  const [annual, setAnnual] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [exporting, setExporting] = useState<'png' | 'print' | null>(null);
  const sheet = useRef<HTMLDivElement>(null);

  const mode = density ?? (roomy ? 'full' : 'compact');
  const menh = chart.palaces.findIndex((p) => p.name === 'Mệnh');
  // Trên màn hình rộng, bảng chi tiết luôn có nội dung: mặc định là cung Mệnh.
  const active = selected ?? (wide ? menh : null);

  const exportPng = async () => {
    setExporting('png');
    try {
      const [{ toBlob }] = await Promise.all([import('html-to-image'), document.fonts.ready]);
      const blob = sheet.current && (await toBlob(sheet.current, { pixelRatio: 2, backgroundColor: '#fbf8f1' }));
      if (!blob) throw new Error('empty');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `la-so-${chart.info.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-${chart.info.viewYear}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      toast('Đã tạo ảnh lá số.');
    } catch (error) {
      console.error(error);
      toast('Chưa tạo được ảnh. Bạn có thể dùng nút In / PDF.', 'error');
    } finally {
      setExporting(null);
    }
  };

  const print = () => {
    flushSync(() => setExporting('print'));
    // Co bản in vừa đúng một trang A4 ngang, dù lá số nhiều sao hay ít sao.
    const root = document.querySelector<HTMLElement>('.print-root')!;
    root.style.setProperty('--fit', String(Math.min(PRINT.width / root.scrollWidth, PRINT.height / root.scrollHeight)));
    document.body.classList.add('printing');
    window.print();
    document.body.classList.remove('printing');
    setExporting(null);
  };

  useEffect(() => {
    if (!wide) setSelected(null);
  }, [wide]);

  const detail = active !== null && (
    <PalaceDetail chart={chart} branch={active} onSelect={setSelected} readingHref={`${base}/luan-giai/cung/${chart.palaces[active].id}${query}`} />
  );

  return (
    <div className="shell pt-6">
      <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2">
        {!roomy && (
          <div role="group" aria-label="Mức chi tiết" className="flex text-sm">
            {([['compact', 'Gọn'], ['full', 'Đầy đủ']] as const).map(([value, label]) => (
              <button key={value} type="button" aria-pressed={mode === value} onClick={() => setDensity(value)}
                className={`min-h-11 border-b-2 px-3 ${mode === value ? 'border-seal font-semibold' : 'border-transparent text-ink-3'}`}>{label}</button>
            ))}
          </div>
        )}
        {mode === 'full' && (
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-seal" checked={annual} onChange={(e) => setAnnual(e.target.checked)} />
            Sao lưu {chart.info.viewYear}
          </label>
        )}
        {mode === 'full' && !roomy && (
          <div className="flex items-center" role="group" aria-label="Thu phóng">
            <button type="button" className="btn-icon" aria-label="Thu nhỏ" disabled={zoom === 0} onClick={() => setZoom(zoom - 1)}><Minus size={18} /></button>
            <span className="w-11 text-center text-sm tabular-nums" aria-live="polite">{ZOOMS[zoom] * 100}%</span>
            <button type="button" className="btn-icon" aria-label="Phóng to" disabled={zoom === ZOOMS.length - 1} onClick={() => setZoom(zoom + 1)}><Plus size={18} /></button>
          </div>
        )}
        <div className="ml-auto flex gap-2">
          <button type="button" className="btn btn-line" disabled={exporting !== null} onClick={exportPng}><Download size={17} aria-hidden />{exporting === 'png' ? 'Đang tạo…' : 'Tải ảnh'}</button>
          <button type="button" className="btn btn-line max-xs:hidden" disabled={exporting !== null} onClick={print}><Printer size={17} aria-hidden />In / PDF</button>
        </div>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          {mode === 'full' && !roomy ? (
            <div className="-mx-4 max-h-[75dvh] overflow-auto overscroll-x-contain border-y border-line px-4 py-4" tabIndex={0} role="region" aria-label="Lá số đầy đủ, cuộn để xem">
              <div style={{ width: FULL_WIDTH, zoom: ZOOMS[zoom] }}>
                <ChartGrid chart={chart} density="full" showAnnual={annual} selected={active} onSelect={setSelected} />
              </div>
            </div>
          ) : (
            <div className={mode === 'compact' ? 'mx-auto max-w-2xl' : ''}>
              <ChartGrid chart={chart} density={mode} showAnnual={annual} selected={active} onSelect={setSelected} />
            </div>
          )}
          <Legend full={mode === 'full'} />
        </div>
        {wide && <aside className="sticky top-4 max-h-[calc(100dvh-2rem)] overflow-y-auto border-l border-line pl-7 pr-1" aria-label="Chi tiết cung">{detail}</aside>}
      </div>

      {!wide && active !== null && <Dialog sheet title="Chi tiết cung" onClose={() => setSelected(null)}>{detail}</Dialog>}

      {exporting === 'png' && createPortal(
        <div aria-hidden className="pointer-events-none fixed left-0 top-0 -z-10 h-0 w-0 overflow-hidden"><ExportSheet ref={sheet} chart={chart} showAnnual={annual} /></div>,
        document.body,
      )}
      {exporting === 'print' && createPortal(<div className="print-root"><ExportSheet chart={chart} showAnnual={annual} /></div>, document.body)}
    </div>
  );
}

function Legend({ full }: { full: boolean }) {
  return (
    <details className="mt-4 text-sm text-ink-2" open={full || undefined}>
      <summary className="inline-flex min-h-9 items-center font-medium text-ink">Cách đọc ký hiệu</summary>
      <ul className="mt-1 space-y-1 leading-relaxed">
        <li>
          Màu sao theo ngũ hành: <span className="text-kim">Kim</span>, <span className="text-moc">Mộc</span>, <span className="text-thuy">Thủy</span>, <span className="text-hoa">Hỏa</span>, <span className="text-tho">Thổ</span>.
        </li>
        {full && <li>Độ sáng của sao: M miếu, V vượng, Đ đắc, B bình, H hãm.</li>}
        {full && <li>Cuối mỗi cung: Đại Vận theo tuổi âm, vòng Tràng Sinh, chi của năm Tiểu Hạn. Ô nền đen là Đại Vận hiện tại, ô nền đồng là Tiểu Hạn năm xem.</li>}
        {!full && <li>Số dưới mỗi cung là Đại Vận theo tuổi âm; ô nền đen là Đại Vận hiện tại.</li>}
        <li>Chọn một cung để thấy tam hợp (tam giác liền nét) và xung chiếu (đường đứt nét).</li>
      </ul>
    </details>
  );
}
