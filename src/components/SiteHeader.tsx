import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { Link, useLocation } from '../lib/router';
import { SAMPLE_ID } from '../services/profiles';
import { LogoMark } from './Logo';

const NAV = [
  { href: '/ho-so', label: 'Hồ sơ' },
  { href: `/la-so/${SAMPLE_ID}`, label: 'Lá số mẫu' },
  { href: '/phuong-phap', label: 'Phương pháp' },
];

export function SiteHeader({ dark }: { dark: boolean }) {
  const { path } = useLocation();
  return (
    <header className={dark ? 'bg-night text-[#f3ead9]' : 'border-b border-line bg-paper'}>
      <div className="shell flex flex-wrap items-center justify-between gap-x-6 py-2 md:min-h-16">
        <Link href="/" className="flex min-h-11 items-center gap-2.5" aria-label="AstroTuVi, trang chủ">
          <span className={dark ? 'text-gold' : 'text-bronze'}><LogoMark /></span>
          <span className="font-serif text-xl font-semibold tracking-tight">AstroTuVi</span>
        </Link>
        <nav aria-label="Chính" className="no-bar order-3 -mx-3 flex w-[calc(100%+1.5rem)] overflow-x-auto md:order-2 md:mx-0 md:ml-auto md:w-auto">
          {NAV.map((item) => {
            const active = path === item.href || path.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-11 items-center whitespace-nowrap px-3 text-[0.9375rem] ${active ? 'font-semibold' : dark ? 'text-ash hover:text-[#f3ead9]' : 'text-ink-2 hover:text-ink'}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="order-2 flex min-h-11 items-center md:order-3"><Account dark={dark} /></div>
      </div>
    </header>
  );
}

function Account({ dark }: { dark: boolean }) {
  const { user, loading, signIn, signOut } = useAuth();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>, fallback: string) => {
    setBusy(true);
    try { await action(); } catch (error) { toast(error instanceof Error ? error.message : fallback, 'error'); } finally { setBusy(false); }
  };

  if (user) {
    return (
      <div className="flex items-center gap-1">
        <span className="max-w-36 truncate text-sm">{user.displayName || user.email}</span>
        <button
          type="button" disabled={busy} aria-label="Đăng xuất" title="Đăng xuất"
          onClick={() => run(async () => { await signOut(); toast('Đã đăng xuất.'); }, 'Đăng xuất chưa thành công.')}
          className={`btn-icon ${dark ? '!text-ash hover:!bg-night-2 hover:!text-paper' : ''}`}
        >
          <LogOut size={18} />
        </button>
      </div>
    );
  }
  return (
    <button type="button" disabled={loading || busy} onClick={() => run(signIn, 'Đăng nhập chưa thành công.')} className={`btn ${dark ? 'btn-night' : 'btn-line'}`}>
      {busy ? 'Đang mở…' : 'Đăng nhập'}
    </button>
  );
}
