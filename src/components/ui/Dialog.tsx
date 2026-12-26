import React, { useEffect, useRef } from 'react';

interface DialogProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** Hộp thoại dựa trên <dialog> của trình duyệt: tự giữ focus và đóng bằng Escape. */
export const Dialog: React.FC<DialogProps> = ({ title, onClose, children }) => {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    const opener = document.activeElement as HTMLElement | null;
    dialog?.showModal();
    return () => {
      dialog?.close();
      // Nút mở hộp thoại có thể đã bị xóa cùng mục của nó.
      if (opener?.isConnected) opener.focus();
      else document.getElementById('noi-dung')?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg bg-mat p-0 text-muc shadow-2xl backdrop:bg-dem/60"
    >
      <div className="truot-vao p-6">
        <h2 id="dialog-title" className="text-[1.75rem] font-bold leading-tight">{title}</h2>
        {children}
      </div>
    </dialog>
  );
};
