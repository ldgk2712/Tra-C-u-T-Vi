import { useCallback, useEffect, useState } from 'react';

export type View = 'home' | 'overview' | 'chart' | 'decades' | 'reading' | 'profiles';

const PATHS: Record<View, string> = {
  home: '', overview: 'tong-quan', chart: 'la-so', decades: 'dai-van', reading: 'luan-giai', profiles: 'ho-so',
};

const parse = (): View => {
  const path = window.location.hash.replace(/^#\/?/, '');
  return (Object.keys(PATHS) as View[]).find((v) => PATHS[v] === path) ?? 'home';
};

/** Đồng bộ màn hình với hash để nút Quay lại của trình duyệt hoạt động. */
export function useView() {
  const [view, setView] = useState<View>(parse);

  useEffect(() => {
    const onChange = () => { setView(parse()); window.scrollTo({ top: 0 }); document.getElementById('noi-dung')?.focus({ preventScroll: true }); };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);

  const navigate = useCallback((next: View) => {
    if (parse() === next) window.scrollTo({ top: 0 });
    else window.location.hash = `/${PATHS[next]}`;
  }, []);

  return [view, navigate] as const;
}
