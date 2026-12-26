import React from 'react';

/** Hai bức tường của Tử Vi Viên ôm lấy sao đế ở giữa. */
export const Logo: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 19.5 6 11.5 13 5.5 21 5.5 26.5 9.5" />
    <path d="M28 14.5 26 21 19.5 26.5 11 26.5 7 23.5" />
    <circle cx="16" cy="16" r="3.6" fill="currentColor" stroke="none" />
  </svg>
);
