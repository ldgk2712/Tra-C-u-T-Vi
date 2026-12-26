import { BRANCHES } from '../lib/chartView';

/** Giá trị gửi cho chartGenerator và khung giờ của 12 canh. */
const HOURS: Record<string, { value: string; range: string }> = {
  ty_bottom: { value: 'ty', range: '23–1 giờ' },
  suu: { value: 'suu', range: '1–3 giờ' },
  dan: { value: 'dan', range: '3–5 giờ' },
  mao: { value: 'mao', range: '5–7 giờ' },
  thin: { value: 'thin', range: '7–9 giờ' },
  ty: { value: 'ty_snake', range: '9–11 giờ' },
  ngo: { value: 'ngo', range: '11–13 giờ' },
  mui: { value: 'mui', range: '13–15 giờ' },
  than: { value: 'than', range: '15–17 giờ' },
  dau: { value: 'dau', range: '17–19 giờ' },
  tuat: { value: 'tuat', range: '19–21 giờ' },
  hoi: { value: 'hoi', range: '21–23 giờ' },
};

export const HOUR_OPTIONS = BRANCHES.map((b) => ({ ...b, ...HOURS[b.id] }));

export const hourLabel = (value?: string) => {
  const hour = HOUR_OPTIONS.find((h) => h.value === value);
  return hour ? `giờ ${hour.name}` : 'chưa có giờ sinh';
};

export const formatDob = (dob?: string) => {
  if (!dob) return 'Chưa có ngày sinh';
  const [y, m, d] = dob.split('-');
  return y && m && d ? `${Number(d)}/${Number(m)}/${y}` : dob;
};
