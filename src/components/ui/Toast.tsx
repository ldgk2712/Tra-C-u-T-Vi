import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { X } from 'lucide-react';

type Tone = 'info' | 'error';
const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => {});

export const useToast = () => useContext(ToastContext);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<{ message: string; tone: Tone } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback((message: string, tone: Tone = 'info') => {
    window.clearTimeout(timer.current);
    setToast({ message, tone });
    timer.current = window.setTimeout(() => setToast(null), tone === 'error' ? 8000 : 4000);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-[60] flex justify-center md:bottom-8">
        {toast && (
          <div className={`truot-vao pointer-events-auto flex max-w-lg items-center gap-3 rounded-lg py-2 pl-5 pr-2 text-sm font-medium shadow-2xl ${toast.tone === 'error' ? 'bg-loi text-white' : 'on-dem'}`}>
            <span>{toast.message}</span>
            <button type="button" onClick={() => setToast(null)} aria-label="Đóng thông báo" className="grid size-10 shrink-0 place-items-center rounded-[4px] outline-offset-0 hover:bg-white/15">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
};
