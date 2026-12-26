import { Suspense, lazy } from 'react';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { Loading } from './components/ui/States';
import { useLocation } from './lib/router';
import { HomePage } from './pages/HomePage';

const LibraryPage = lazy(() => import('./pages/LibraryPage'));
const ChartPage = lazy(() => import('./pages/ChartPage'));
const MethodPage = lazy(() => import('./pages/MethodPage'));
const QueuePage = lazy(() => import('./pages/QueuePage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function route(path: string) {
  if (path === '/') return <HomePage />;
  if (path === '/ho-so') return <LibraryPage />;
  if (path === '/phuong-phap') return <MethodPage />;
  if (path === '/quan-ly') return <QueuePage />;
  const chart = /^\/la-so\/([^/]+)(?:\/(.*))?$/.exec(path);
  if (chart) return <ChartPage key={chart[1]} id={decodeURIComponent(chart[1])} section={chart[2] ?? ''} />;
  return <NotFoundPage />;
}

export default function App() {
  const { path } = useLocation();
  return (
    <div className="flex min-h-dvh flex-col">
      <a href="#noi-dung" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-paper focus:px-4 focus:py-2">
        Tới nội dung chính
      </a>
      <SiteHeader dark={path === '/'} />
      <main id="noi-dung" className="flex-1">
        <ErrorBoundary key={path}>
          <Suspense fallback={<Loading label="Đang mở trang" />}>{route(path)}</Suspense>
        </ErrorBoundary>
      </main>
      <SiteFooter />
    </div>
  );
}
