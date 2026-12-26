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
  <div role="alert" className="max-w-xl border border-loi bg-mat p-5">
    <p className="font-semibold text-loi">{title}</p>
    <p className="mt-1 text-sm">{children}</p>
    <Button className="mt-4" onClick={onRetry}>{action}</Button>
  </div>
);
