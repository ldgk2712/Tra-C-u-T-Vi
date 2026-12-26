import type { ReactNode } from 'react';

export function Loading({ label }: { label: string }) {
  return (
    <div className="shell flex items-center gap-3 py-24 text-ink-2" role="status">
      <span className="animate-blink size-2 rotate-45 bg-seal" aria-hidden />
      {label}…
    </div>
  );
}

export function Notice({ title, children, tone = 'plain' }: { title?: string; children: ReactNode; tone?: 'plain' | 'error' }) {
  return (
    <div role={tone === 'error' ? 'alert' : undefined} className={`border-l-2 px-4 py-3 text-sm leading-relaxed ${tone === 'error' ? 'border-seal bg-seal-wash' : 'border-gold bg-wash'}`}>
      {title && <p className="font-semibold">{title}</p>}
      <div className="text-ink-2">{children}</div>
    </div>
  );
}
