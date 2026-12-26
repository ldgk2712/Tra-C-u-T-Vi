import React from 'react';

/** Bàn 12 cung thu nhỏ với sao Tử Vi ở Thiên Bàn. */
export const Logo: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <rect width="32" height="32" fill="var(--color-tim)" />
    <path d="M8 0v32M24 0v32M0 8h32M0 24h32M16 0v8M16 24v8M0 16h8M24 16h8" stroke="var(--color-nen)" strokeWidth="1.25" fill="none" />
    <rect x="8" y="8" width="16" height="16" fill="var(--color-dem)" />
    <path d="M16 9.5 17.6 14.4 22.5 16 17.6 17.6 16 22.5 14.4 17.6 9.5 16 14.4 14.4Z" fill="#fff" />
  </svg>
);
