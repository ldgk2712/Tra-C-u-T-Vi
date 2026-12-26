import React, { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { AppShell } from './components/AppShell';
import type { BirthForm } from './components/BirthBoard';
import { ChartView } from './components/ChartView';
import { DecadesView } from './components/DecadesView';
import { HomeView } from './components/HomeView';
import { OverviewView } from './components/OverviewView';
import { PalaceMap } from './components/PalaceMap';
import { ProfilesView } from './components/ProfilesView';
import type { ReadingTarget } from './components/ReadingView';
import { Button } from './components/ui/Button';
import { useToast } from './components/ui/Toast';
import { useAuth } from './contexts/AuthContext';
import { useHoroscopes, type Horoscope } from './hooks/useHoroscopes';
import { useReadings } from './hooks/useReadings';
import { findPalace, type ChartData } from './lib/chartView';
import { db, logOut, signInWithGoogle } from './lib/firebase';
import { useView, type View } from './lib/route';
import { clearSession, loadSession, saveSession, type ChartInput } from './lib/session';
import { generateChart, updateChartYear } from './utils/chartGenerator';

const ReadingView = lazy(() => import('./components/ReadingView').then((m) => ({ default: m.ReadingView })));
const ChatPanel = lazy(() => import('./components/ChatPanel').then((m) => ({ default: m.ChatPanel })));

const SAMPLE: ChartInput = { name: 'Lá số mẫu', dob: '1990-05-15', hour: 'thin', gender: 'Nữ giới', viewYear: String(new Date().getFullYear()), isMock: true };

interface OpenChart {
  key: string;
  input: ChartInput;
  data: ChartData;
}

function buildChart(input: ChartInput): OpenChart | null {
  const data = generateChart(input);
  // generateChart trả về lá số mẫu dựng sẵn khi tính lỗi; không được hiện như lá số thật.
  if (data.centralInfo.isMock) return null;
  if (input.isMock) data.centralInfo.isMock = true;
  if (input.id) data.centralInfo.docId = input.id;
  data.centralInfo.analyses = input.analyses ?? {};
  return { key: `${Date.now()}-${Math.random()}`, input, data };
}

function restore(): OpenChart | null {
  const input = loadSession();
  if (!input) return null;
  try { return buildChart(input); } catch { return null; }
}

const PAGE_TITLE: Record<View, string> = {
  home: 'Lập lá số Tử Vi', overview: 'Tổng quan lá số', chart: 'Lá số', decades: '12 đại vận', reading: 'Luận giải', profiles: 'Hồ sơ lá số',
};

const Loading = () => <div className="khung py-16"><p role="status">Đang mở…</p></div>;

function App() {
  const { user, loading: authLoading } = useAuth();
  const toast = useToast();
  const [view, navigate] = useView();
  const [stored, setOpen] = useState<OpenChart | null>(restore);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [target, setTarget] = useState<ReadingTarget | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const store = useHoroscopes();

  // Lá số có chủ chỉ hiện khi đúng tài khoản đó đang đăng nhập.
  const owner = stored?.input.uid;
  const open = owner && owner !== user?.uid ? null : stored;
  const checkingOwner = !!owner && authLoading;
  const chart = open?.data ?? null;
  const info = chart?.centralInfo;
  const readings = useReadings(open?.key ?? '', info?.analyses, info?.docId, info?.viewYear ?? '', store.patchAnalyses);

  // Lá số riêng tư không được ở lại trên máy sau khi đăng xuất hoặc đổi tài khoản.
  // Lá số lập lúc chưa đăng nhập thuộc về tài khoản đăng nhập sau đó.
  useEffect(() => {
    if (authLoading || !stored) return;
    if (owner && owner !== user?.uid) {
      setOpen(null);
      clearSession();
    } else if (!owner && user) {
      setOpen({ ...stored, input: { ...stored.input, uid: user.uid } });
    }
  }, [stored, owner, user, authLoading]);

  useEffect(() => {
    if (open) saveSession({ ...open.input, viewYear: open.data.centralInfo.viewYear, id: open.data.centralInfo.docId, analyses: readings.analyses });
  }, [open, readings.analyses]);

  const save = async (target: OpenChart, analyses: ChartInput['analyses'] = {}) => {
    if (!user) return;
    setSaving(true);
    try {
      const { name, dob, hour, gender, viewYear } = target.input;
      const ref = await addDoc(collection(db, 'horoscopes'), {
        uid: user.uid, name, dob, hour, gender, viewYear, createdAt: new Date().toISOString(), analyses,
      });
      readings.attachDoc(target.key, ref.id);
      setOpen((prev) => (prev?.key === target.key
        ? { ...prev, data: { ...prev.data, centralInfo: { ...prev.data.centralInfo, docId: ref.id } } }
        : prev));
      void store.reload();
    } catch (error) {
      console.error('Error saving horoscope to Firestore', error);
      toast('Chưa lưu được lá số. Bạn có thể lưu lại ở trang Tổng quan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const openChart = (input: ChartInput) => {
    const next = buildChart({ ...input, uid: user?.uid });
    if (!next) {
      toast('Không lập được lá số từ thông tin này. Kiểm tra lại ngày và giờ sinh.', 'error');
      return;
    }
    setOpen(next);
    setSelectedId(null);
    setTarget(null);
    setChatOpen(false);
    navigate('overview');
    if (user && !input.isMock && !input.id) void save(next);
  };

  const openSaved = (item: Horoscope) => {
    if (!item.dob || !item.hour) {
      toast('Lá số này thiếu ngày hoặc giờ sinh nên không mở được. Hãy lập lại lá số mới.', 'error');
      return;
    }
    openChart({
      id: item.id,
      name: item.name || '',
      dob: item.dob || '',
      hour: item.hour || '',
      gender: item.gender || 'Nam giới',
      viewYear: item.viewYear || new Date().getFullYear().toString(),
      analyses: item.analyses || {},
    });
  };

  const changeYear = (year: number) => setOpen((prev) => (prev ? { ...prev, data: updateChartYear(prev.data, year) } : prev));

  const onDeleted = (id: string) => {
    if (open?.data.centralInfo.docId === id) { setOpen(null); clearSession(); }
  };

  const signIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== 'auth/cancelled-popup-request') {
        toast(code === 'auth/popup-blocked'
          ? 'Trình duyệt đã chặn cửa sổ đăng nhập. Cho phép cửa sổ bật lên rồi thử lại.'
          : 'Chưa đăng nhập được với Google. Hãy thử lại.', 'error');
      }
    } finally {
      setSigningIn(false);
    }
  };

  const signOut = async () => {
    try { await logOut(); navigate('home'); } catch { toast('Chưa đăng xuất được. Hãy thử lại.', 'error'); }
  };

  const openPalace = (id: string) => { setSelectedId(id); navigate('chart'); };
  const openReading = (next: ReadingTarget | null) => { setTarget(next); navigate('reading'); };
  const closeChat = useCallback(() => setChatOpen(false), []);

  // Chat phủ kín màn hình trên mobile, và ngoài lá số thì không còn ngữ cảnh để hỏi.
  useEffect(() => {
    if (view === 'home' || view === 'profiles' || window.matchMedia('(max-width: 767px)').matches) setChatOpen(false);
  }, [view]);

  useEffect(() => {
    const title = view !== 'home' && view !== 'profiles' && info ? `${PAGE_TITLE[view]} của ${info.name}` : PAGE_TITLE[view];
    document.title = `${title} | AstroTuVi`;
  }, [view, info]);

  const activeId = useMemo(
    () => selectedId ?? (chart && findPalace(chart.palaces, 'Mệnh')?.id) ?? 'ngo',
    [selectedId, chart],
  );

  const saveSlot = info && !info.isMock && (
    info.docId ? <p className="text-sm text-muc-phu">Đã lưu vào hồ sơ</p>
      : user ? <Button variant="secondary" disabled={saving} onClick={() => open && void save(open, readings.analyses)}>{saving ? 'Đang lưu…' : 'Lưu lá số'}</Button>
        : !authLoading && <Button variant="secondary" onClick={signIn} disabled={signingIn}>Đăng nhập để lưu lá số</Button>
  );

  let page: React.ReactNode;
  if (view === 'home') {
    page = <HomeView store={store} onGenerate={(data: BirthForm) => openChart(data)} onOpen={openSaved} onSample={() => openChart(SAMPLE)} onProfiles={() => navigate('profiles')} onDeleted={onDeleted} />;
  } else if (view === 'profiles') {
    page = <ProfilesView store={store} signingIn={signingIn} onSignIn={signIn} onSignOut={signOut} onOpen={openSaved} onCreate={() => navigate('home')} onDeleted={onDeleted} />;
  } else if (checkingOwner) {
    page = <Loading />;
  } else if (!chart) {
    page = (
      <div className="khung grid gap-10 py-10 md:grid-cols-2 md:items-center md:py-16 lg:gap-16">
        <div className="max-w-xl">
          <h1 className="text-[2.5rem] font-bold leading-[1.08] md:text-[3.25rem]">Chưa có lá số nào đang mở</h1>
          <p className="mt-4 text-muc-phu">Lập lá số mới từ ngày giờ sinh, hoặc mở lại lá số đã lưu trong hồ sơ.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button onClick={() => navigate('home')}>Lập lá số</Button>
            <Button variant="secondary" onClick={() => navigate('profiles')}>Mở hồ sơ</Button>
          </div>
        </div>
        <PalaceMap />
      </div>
    );
  } else if (view === 'overview') {
    page = <OverviewView chart={chart} saveSlot={saveSlot} onOpenPalace={openPalace} onChart={() => navigate('chart')} onDecades={() => navigate('decades')} onReading={() => openReading(null)} onAsk={() => setChatOpen(true)} />;
  } else if (view === 'chart') {
    page = <ChartView chart={chart} selectedId={activeId} onSelect={setSelectedId} onYearChange={changeYear} onRead={(id) => openReading({ kind: 'palaces', key: id, start: true })} hasReading={(id) => !!readings.text('palaces', id)} />;
  } else if (view === 'decades') {
    page = <DecadesView key={open?.key} chart={chart} onOpenPalace={openPalace} onOpenYear={(year, id) => { changeYear(year); openPalace(id); }} onRead={() => openReading({ kind: 'self', key: 'xu-huong-dai-van', start: true })} />;
  } else {
    page = <ReadingView key={open?.key} chart={chart} readings={readings} target={target} onTarget={setTarget} onCreate={() => navigate('home')} />;
  }

  return (
    <AppShell view={view} hasChart={!!chart} isSample={!!info?.isMock} signingIn={signingIn} onNavigate={navigate} onSignIn={signIn} onAsk={() => setChatOpen(true)}>
      <Suspense fallback={<Loading />}>{page}</Suspense>
      {chart && open && (
        <Suspense fallback={null}><ChatPanel chart={chart} chartKey={open.key} open={chatOpen} onClose={closeChat} /></Suspense>
      )}
    </AppShell>
  );
}

export default App;
