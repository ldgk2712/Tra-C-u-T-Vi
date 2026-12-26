import React from 'react';
import { BookOpenText, Grid3x3, House, MessageCircle, Milestone, UserRound } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { View } from '../lib/route';
import { cn } from '../lib/utils';
import { Button } from './ui/Button';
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

const TABS: { view: View; label: string; icon: typeof House }[] = [
  { view: 'overview', label: 'Tổng quan', icon: House },
  { view: 'chart', label: 'Lá số', icon: Grid3x3 },
  { view: 'decades', label: 'Đại vận', icon: Milestone },
  { view: 'reading', label: 'Luận giải', icon: BookOpenText },
];

export const AppShell: React.FC<AppShellProps> = ({ view, hasChart, isSample, signingIn, onNavigate, onSignIn, onAsk, children }) => {
  const { user, loading } = useAuth();
  const inChart = hasChart && view !== 'home' && view !== 'profiles';

  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#noi-dung" onClick={(e) => { e.preventDefault(); document.getElementById('noi-dung')?.focus(); }} className="sr-only z-50 bg-mat px-4 py-3 font-semibold text-tim focus:not-sr-only focus:fixed focus:left-4 focus:top-2">Đến nội dung chính</a>

      <header className="sticky top-0 z-30 border-b border-ke bg-nen">
        <div className="khung flex h-16 items-center gap-3 md:gap-8">
          <button type="button" onClick={() => onNavigate('home')} aria-label="AstroTuVi, về trang chủ" className="flex min-h-11 shrink-0 items-center gap-2.5">
            <Logo className="size-8" />
            <span translate="no" className={cn('font-serif text-[1.625rem] font-bold leading-none', inChart && 'max-lg:md:sr-only')}>AstroTuVi</span>
          </button>

          {hasChart && (
            <nav aria-label="Lá số đang xem" className="hidden h-full md:flex">
              {TABS.map((t) => (
                <button key={t.view} type="button" aria-current={view === t.view ? 'page' : undefined} onClick={() => onNavigate(t.view)}
                  className={cn('h-full whitespace-nowrap border-b-[3px] border-t-[3px] border-transparent px-3.5 text-[0.9375rem] font-medium transition-colors focus-visible:-outline-offset-3', view === t.view ? 'border-b-tim text-tim' : 'hover:text-tim')}>
                  {t.label}
                </button>
              ))}
            </nav>
          )}

          <div className="ml-auto flex items-center gap-2">
            {inChart && (
              <Button variant="secondary" className="hidden px-4 md:inline-flex" onClick={onAsk}>
                <MessageCircle size={17} strokeWidth={1.75} aria-hidden="true" />Hỏi AI
              </Button>
            )}
            {!loading && (user ? (
              <button type="button" onClick={() => onNavigate('profiles')} aria-current={view === 'profiles' ? 'page' : undefined} aria-label="Hồ sơ lá số của bạn" className="flex min-h-11 items-center gap-2 rounded-[4px] px-2 text-sm font-semibold hover:text-tim">
                {user.photoURL
                  ? <img src={user.photoURL} alt="" width={32} height={32} referrerPolicy="no-referrer" className="size-8 rounded-full" />
                  : <span className="grid size-8 place-items-center rounded-full bg-tim text-white">{(user.displayName || user.email || 'U')[0].toUpperCase()}</span>}
                <span className="hidden max-w-36 truncate lg:inline">Hồ sơ</span>
              </button>
            ) : (
              <>
                <Button variant="text" onClick={() => onNavigate('profiles')} aria-label="Hồ sơ lá số" className="min-w-11 text-muc hover:text-tim max-[359px]:hidden"><UserRound size={20} strokeWidth={1.75} aria-hidden="true" /><span className="hidden lg:inline">Hồ sơ</span></Button>
                <Button variant="secondary" className="whitespace-nowrap px-4" onClick={onSignIn} disabled={signingIn}>{signingIn ? 'Đang mở…' : 'Đăng nhập'}</Button>
              </>
            ))}
          </div>
        </div>
      </header>

      {inChart && isSample && (
        <div className="bg-tim-nhat">
          <p className="khung flex flex-wrap items-center gap-x-3 py-1.5 text-sm">Bạn đang xem lá số mẫu.
            <button type="button" onClick={() => onNavigate('home')} className="min-h-9 font-semibold text-tim underline underline-offset-4">Lập lá số của bạn</button>
          </p>
        </div>
      )}

      <main id="noi-dung" tabIndex={-1} className="flex-1 outline-none">{children}</main>

      <footer className={cn('border-t border-ke', hasChart && 'max-md:pb-20')}>
        <p className="khung py-6 text-sm text-muc-phu">AstroTuVi lập lá số để bạn tham khảo và tự hiểu mình. Quyết định vẫn là của bạn.</p>
      </footer>

      {hasChart && (
        <nav aria-label="Điều hướng lá số" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-vien bg-mat pb-[env(safe-area-inset-bottom)] md:hidden">
          {TABS.map(({ view: v, label, icon: Icon }) => (
            <button key={v} type="button" aria-current={view === v ? 'page' : undefined} onClick={() => onNavigate(v)}
              className={cn('flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium focus-visible:-outline-offset-3', view === v ? 'bg-tim-nhat font-semibold text-tim' : 'text-muc-phu')}>
              <Icon size={21} strokeWidth={1.75} aria-hidden="true" />{label}
            </button>
          ))}
          <button type="button" onClick={onAsk} className="flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muc-phu focus-visible:-outline-offset-3">
            <MessageCircle size={21} strokeWidth={1.75} aria-hidden="true" />Hỏi AI
          </button>
        </nav>
      )}
    </div>
  );
};
