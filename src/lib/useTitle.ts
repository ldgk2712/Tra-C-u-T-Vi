import { useEffect } from 'react';

export function useTitle(title: string) {
  useEffect(() => { document.title = title ? `${title} – AstroTuVi` : 'AstroTuVi – Lập và đọc lá số Tử Vi'; }, [title]);
}
