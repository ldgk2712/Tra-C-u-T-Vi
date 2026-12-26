import { Compass, LayoutGrid, MessageCircle, Minus, Plus, ScrollText } from 'lucide-react';
import { Suspense, lazy, useMemo } from 'react';
import { ChartBoard } from '../components/chart/ChartBoard';
import { Overview } from '../components/overview/Overview';
import { Loading, Notice } from '../components/ui/States';
import { useAuth } from '../contexts/AuthContext';
import { useProfiles } from '../contexts/ProfilesContext';
import { useToast } from '../contexts/ToastContext';
import { ChartError, generateChart, withViewYear } from '../core/chart';
import { hourOf } from '../core/constants';
import { formatDate } from '../core/lunar';
import type { Chart } from '../core/types';
import { Link, navigate, useLocation } from '../lib/router';
import { useTitle } from '../lib/useTitle';
import { SAMPLE_ID, toBirth } from '../services/profiles';

const ReadingSection = lazy(() => import('../components/reading/ReadingSection'));
const ChatSection = lazy(() => import('../components/reading/ChatSection'));

const TABS = [
  { slug: '', label: 'Tổng quan', icon: Compass },
  { slug: 'thien-ban', label: 'Thiên bàn', icon: LayoutGrid },
  { slug: 'luan-giai', label: 'Luận giải', icon: ScrollText },
  { slug: 'hoi-dap', label: 'Hỏi đáp', icon: MessageCircle },
];

export default function ChartPage({ id, section }: { id: string; section: string }) {
  const { find, status } = useProfiles();
  const { user, signIn } = useAuth();
  const toast = useToast();
  const { query } = useLocation();
  const profile = find(id);
  const thisYear = new Date().getFullYear();
  const viewYear = Number(query.get('nam')) || thisYear;

  const natal = useMemo(() => {
    if (!profile) return null;
    try { return { chart: generateChart(toBirth(profile, thisYear)) }; } catch (error) {
      if (error instanceof ChartError) return { error: error.message };
      throw error;
    }
  }, [profile, thisYear]);
  const chart = useMemo<Chart | null>(() => {
    if (!natal?.chart) return null;
    const { lunar } = natal.chart.info;
    return withViewYear(natal.chart, Math.min(Math.max(viewYear, lunar.year), lunar.year + 120));
  }, [natal, viewYear]);

  useTitle(profile ? profile.name : 'Lá số');

  if (!profile) {
    if (status === 'loading') return <Loading label="Đang mở lá số" />;
    return (
      <div className="shell py-20">
        <h1 className="text-4xl">Không tìm thấy lá số</h1>
        <p className="mt-3 max-w-prose text-ink-2">
          {status === 'error' ? 'Chưa tải được hồ sơ trong tài khoản. Kiểm tra mạng rồi tải lại trang.'
            : user ? 'Hồ sơ này đã bị xóa hoặc không thuộc tài khoản của bạn.'
              : 'Hồ sơ này nằm trong tài khoản, đã bị xóa, hoặc được lưu trên thiết bị khác.'}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          {!user && <button type="button" className="btn btn-seal" onClick={() => signIn().catch((e: Error) => toast(e.message, 'error'))}>Đăng nhập</button>}
          <Link href="/ho-so" className="btn btn-line">Xem hồ sơ</Link>
        </div>
      </div>
    );
  }
  if (!chart) {
    return (
      <div className="shell py-20">
        <h1 className="text-4xl">Chưa dựng được lá số</h1>
        <div className="mt-4 max-w-prose"><Notice tone="error">{natal?.error} Hãy mở Hồ sơ và bổ sung thông tin sinh của “{profile.name}”.</Notice></div>
        <Link href="/ho-so" className="btn btn-ink mt-6">Mở Hồ sơ</Link>
      </div>
    );
  }

  const [tab, ...rest] = section.split('/');
  const base = `/la-so/${id}`;
  const search = chart.info.viewYear === thisYear ? '' : `?nam=${chart.info.viewYear}`;
  const { info } = chart;
  const setYear = (year: number) =>
    navigate(`${base}${section ? `/${section}` : ''}${year === thisYear ? '' : `?nam=${year}`}`, { replace: true, keepScroll: true });

  return (
    <>
      <div className="border-b border-line">
        <div className="shell flex flex-wrap items-end justify-between gap-x-8 gap-y-3 pt-7">
          <div className="min-w-0">
            <h1 className="text-[clamp(1.75rem,5vw,2.5rem)] leading-tight [overflow-wrap:anywhere]">{info.name}</h1>
            <p className="mt-1 text-sm text-ink-2 tabular-nums">
              {formatDate(info.solar)} · giờ {hourOf(info.hour)!.branch} · {info.amDuong} · {info.yearCanChi}
            </p>
          </div>
          <YearStepper year={info.viewYear} label={info.viewYearCanChi} min={info.lunar.year} max={info.lunar.year + 120} thisYear={thisYear} onChange={setYear} />
          <nav aria-label="Lá số" className="fixed inset-x-0 bottom-0 z-30 grid w-full grid-cols-4 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] md:static md:flex md:border-0 md:pb-0">
            {TABS.map(({ slug, label, icon: Icon }) => {
              const active = tab === slug;
              return (
                <Link key={slug} href={`${base}${slug ? `/${slug}` : ''}${search}`} aria-current={active ? 'page' : undefined}
                  className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs md:-mb-px md:mr-7 md:min-h-12 md:flex-row md:border-b-2 md:text-[0.9375rem] ${active ? 'border-seal font-semibold text-seal md:text-ink' : 'border-transparent text-ink-2 hover:text-ink'}`}>
                  <Icon size={20} className="md:hidden" aria-hidden />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>
      </div>
      {id === SAMPLE_ID && tab === '' && (
        <div className="shell pt-6"><Notice>Đây là lá số mẫu, tính từ một ngày giờ minh họa. <Link className="link" href="/">Lập lá số của bạn</Link> để đọc nội dung dành cho mình.</Notice></div>
      )}
      {tab === '' && <Overview chart={chart} base={base} query={search} />}
      {tab === 'thien-ban' && <ChartBoard chart={chart} base={base} query={search} />}
      <Suspense fallback={<Loading label="Đang mở" />}>
        {tab === 'luan-giai' && <ReadingSection profile={profile} chart={chart} base={base} query={search} kindSlug={rest[0] ?? ''} topic={rest[1] ?? ''} />}
        {tab === 'hoi-dap' && <ChatSection profile={profile} chart={chart} base={base} query={search} />}
      </Suspense>
      {!TABS.some((t) => t.slug === tab) && <div className="shell py-16"><p>Không có phần này. <Link className="link" href={base}>Về tổng quan</Link></p></div>}
    </>
  );
}

function YearStepper({ year, label, min, max, thisYear, onChange }: { year: number; label: string; min: number; max: number; thisYear: number; onChange: (y: number) => void }) {
  return (
    <div className="-ml-3 flex items-center gap-1 sm:-mr-3 sm:ml-0" role="group" aria-label="Năm xem">
      <button type="button" className="btn-icon" aria-label="Năm trước" disabled={year <= min} onClick={() => onChange(year - 1)}><Minus size={18} /></button>
      <label className="flex items-baseline gap-2">
        <span className="text-sm text-ink-3">Năm xem</span>
        <select value={year} onChange={(e) => onChange(Number(e.target.value))} className="min-h-11 bg-transparent font-serif text-xl font-semibold">
          {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <span className="text-sm text-ink-2" aria-live="polite">{label}</span>
      </label>
      <button type="button" className="btn-icon" aria-label="Năm sau" disabled={year >= max} onClick={() => onChange(year + 1)}><Plus size={18} /></button>
      {year !== thisYear && <button type="button" className="link min-h-11 text-sm" onClick={() => onChange(thisYear)}>Về {thisYear}</button>}
    </div>
  );
}
