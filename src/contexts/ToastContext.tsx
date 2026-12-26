import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

type Tone = 'info' | 'error';
const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; tone: Tone } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((message: string, tone: Tone = 'info') => {
    clearTimeout(timer.current);
    setToast({ message, tone });
    timer.current = setTimeout(() => setToast(null), tone === 'error' ? 7000 : 4000);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex justify-center md:bottom-6">
        {toast && (
          <p className={`animate-rise max-w-md rounded-[3px] px-4 py-3 text-sm shadow-lg ${toast.tone === 'error' ? 'bg-seal text-white' : 'bg-ink text-paper'}`}>
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext.Provider>
  );
}
