import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';

/** Hộp thoại dựa trên <dialog> gốc: tự giữ tiêu điểm, đóng bằng Esc và khi bấm ra nền. */
export function Dialog({ title, onClose, children, sheet = false }: { title: string; onClose: () => void; children: ReactNode; sheet?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = overflow; dialog.close(); };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className={`bg-paper p-0 shadow-2xl backdrop:bg-night/60 ${sheet
        ? 'animate-sheet mt-auto mb-0 max-h-[85dvh] w-full max-w-none rounded-t-xl'
        : 'm-auto max-h-[90dvh] w-[min(32rem,calc(100vw-2rem))] max-w-none rounded-[4px]'}`}
    >
      <div className="flex max-h-[inherit] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-line py-2 pl-5 pr-2">
          <h2 className="text-xl">{title}</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Đóng"><X size={20} /></button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-5">{children}</div>
      </div>
    </dialog>
  );
}
