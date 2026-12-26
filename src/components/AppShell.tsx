import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import type { View } from '../lib/route';
import { cn } from '../lib/utils';
import { Logo } from './ui/Logo';

interface AppShellProps {
  view: View;
  hasChart: boolean;
  isSample: boolean;
  signingIn: boolean;
  onNavigate: (view: View) => void;
  onSignIn: () => void;
  onAsk: () => void;
  children: React.ReactNode;
}

const TABS: { view: View; label: string }[] = [
  { view: 'overview', label: 'Tổng quan' },
  { view: 'chart', label: 'Lá số' },
  { view: 'decades', label: 'Đại vận' },
  { view: 'reading', label: 'Luận giải' },
];

const tab = (on: boolean) => cn(
  'min-h-11 h-full whitespace-nowrap px-3 text-base transition-colors focus-visible:-outline-offset-3',
  on ? 'bg-muc font-bold text-men' : 'font-medium hover:bg-ngoc-dam',
);

const foot = (on: boolean) => cn(
  'min-h-14 whitespace-nowrap text-[0.8125rem] max-[359px]:text-xs leading-tight [font-stretch:88%] focus-visible:-outline-offset-3',
  on ? 'bg-men font-bold text-muc' : 'font-medium',
);

export const AppShell: React.FC<AppShellProps> = ({ view, hasChart, isSample, signingIn, onNavigate, onSignIn, onAsk, children }) => {
  const { user, loading } = useAuth();
  const inChart = hasChart && view !== 'home' && view !== 'profiles';

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#noi-dung" onClick={(e) => { e.preventDefault(); document.getElementById('noi-dung')?.focus(); }} className="sr-only z-50 bg-men px-4 py-3 font-semibold text-son focus:not-sr-only focus:fixed focus:left-4 focus:top-2">Đến nội dung chính</a>

      <header className="sticky top-0 z-30 bg-ngoc">
        <div className="khung flex h-14 items-center gap-4 lg:gap-10">
          <button type="button" onClick={() => onNavigate('home')} aria-label="AstroTuVi, về trang chủ" className="flex min-h-11 shrink-0 items-center gap-2">
            <Logo className="size-7" />
            <span translate="no" className={cn('chu-lon text-[1.375rem]', inChart && 'max-lg:md:sr-only')}>AstroTuVi</span>
          </button>

          {hasChart && (
            <nav aria-label="Lá số đang xem" className="hidden h-full gap-1 md:flex">
              {TABS.map((t) => (
                <button key={t.view} type="button" aria-current={view === t.view ? 'page' : undefined} onClick={() => onNavigate(t.view)} className={tab(view === t.view)}>{t.label}</button>
              ))}
              {inChart && <button type="button" onClick={onAsk} className={tab(false)}>Hỏi AI</button>}
            </nav>
          )}

          <div className="ml-auto flex items-center">
            {!loading && (user ? (
              <button type="button" onClick={() => onNavigate('profiles')} aria-current={view === 'profiles' ? 'page' : undefined} aria-label="Hồ sơ lá số của bạn" className="flex min-h-11 items-center gap-2 font-medium hover:text-son-dam">
                <span className="max-md:sr-only">Hồ sơ</span>
                {user.photoURL
                  ? <img src={user.photoURL} alt="" width={32} height={32} referrerPolicy="no-referrer" className="size-8" />
                  : <span className="on-muc grid size-8 place-items-center font-bold">{(user.displayName || user.email || 'U')[0].toUpperCase()}</span>}
              </button>
            ) : (
              <>
                <button type="button" onClick={() => onNavigate('profiles')} aria-label="Hồ sơ lá số" className={cn(tab(view === 'profiles'), 'max-[359px]:hidden')}>Hồ sơ</button>
                <button type="button" onClick={onSignIn} disabled={signingIn} className={cn(tab(false), '-mr-3')}>{signingIn ? 'Đang mở…' : 'Đăng nhập'}</button>
              </>
            ))}
          </div>
        </div>
      </header>

      {inChart && isSample && (
        <div className="bg-men">
          <p className="khung flex flex-wrap items-center gap-x-3 text-[0.9375rem]">Bạn đang xem lá số mẫu.
            <button type="button" onClick={() => onNavigate('home')} className="min-h-11 font-semibold text-son underline underline-offset-4">Lập lá số của bạn</button>
          </p>
        </div>
      )}

      <main id="noi-dung" tabIndex={-1} className="flex-1 outline-none">{children}</main>

      <footer className={cn(hasChart && 'max-md:pb-16')}>
        <p className="khung py-8 text-[0.9375rem]">AstroTuVi lập lá số để bạn tham khảo và tự hiểu mình. Quyết định vẫn là của bạn.</p>
      </footer>

      {hasChart && (
        <nav aria-label="Điều hướng lá số" className="on-muc fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 pb-[env(safe-area-inset-bottom)] md:hidden">
          {TABS.map(({ view: v, label }) => (
            <button key={v} type="button" aria-current={view === v ? 'page' : undefined} onClick={() => onNavigate(v)} className={foot(view === v)}>{label}</button>
          ))}
          <button type="button" onClick={onAsk} className={foot(false)}>Hỏi AI</button>
        </nav>
      )}
    </div>
  );
};
