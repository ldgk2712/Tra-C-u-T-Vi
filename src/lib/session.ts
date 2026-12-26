import type { CentralInfo } from '../data/mockData';

export interface ChartInput {
  name: string;
  dob: string;
  hour: string;
  gender: string;
  viewYear: string;
  id?: string;
  /** Tài khoản sở hữu lá số; không có nghĩa là lá số của khách. */
  uid?: string;
  isMock?: boolean;
  analyses?: CentralInfo['analyses'];
}

const KEY = 'astrotuvi:la-so';

/** Nhớ lá số đang mở trong tab này để tải lại trang không bị mất. Hết khi đóng tab. */
export function saveSession(input: ChartInput) {
  try { sessionStorage.setItem(KEY, JSON.stringify(input)); } catch { /* bộ nhớ đầy hoặc bị chặn: bỏ qua */ }
}

export function loadSession(): ChartInput | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ChartInput) : null;
  } catch { return null; }
}

export function clearSession() {
  try { sessionStorage.removeItem(KEY); } catch { /* bỏ qua */ }
}
