import React from 'react';
import { Button } from './Button';

interface ErrorBoxProps {
  title: string;
  action: string;
  onRetry: () => void;
  children: React.ReactNode;
}

/** Khung lỗi dùng chung: nói điều gì hỏng, vì sao, và một nút để thử lại. */
export const ErrorBox: React.FC<ErrorBoxProps> = ({ title, action, onRetry, children }) => (
  <div role="alert" className="max-w-xl bg-men p-5 shadow-[inset_0_0_0_3px_var(--color-loi)]">
    <p className="text-lg font-bold text-loi">{title}</p>
    <p className="mt-1">{children}</p>
    <Button className="mt-4" onClick={onRetry}>{action}</Button>
  </div>
);
