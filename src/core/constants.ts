import type { Element, HourKey } from './types';

export const HOURS: { key: HourKey; branch: string; range: string; hour: number }[] = [
  { key: 'ty', branch: 'Tý', range: '23:00 – 00:59', hour: 0 },
  { key: 'suu', branch: 'Sửu', range: '01:00 – 02:59', hour: 2 },
  { key: 'dan', branch: 'Dần', range: '03:00 – 04:59', hour: 4 },
  { key: 'mao', branch: 'Mão', range: '05:00 – 06:59', hour: 6 },
  { key: 'thin', branch: 'Thìn', range: '07:00 – 08:59', hour: 8 },
  { key: 'ty_snake', branch: 'Tỵ', range: '09:00 – 10:59', hour: 10 },
  { key: 'ngo', branch: 'Ngọ', range: '11:00 – 12:59', hour: 12 },
  { key: 'mui', branch: 'Mùi', range: '13:00 – 14:59', hour: 14 },
  { key: 'than', branch: 'Thân', range: '15:00 – 16:59', hour: 16 },
  { key: 'dau', branch: 'Dậu', range: '17:00 – 18:59', hour: 18 },
  { key: 'tuat', branch: 'Tuất', range: '19:00 – 20:59', hour: 20 },
  { key: 'hoi', branch: 'Hợi', range: '21:00 – 22:59', hour: 22 },
];

export const hourOf = (key: string) => HOURS.find((h) => h.key === key);

/** Mã cung theo địa chi, Tý → Hợi. `ty` là Tỵ, `ty_bottom` là Tý (giữ tương thích dữ liệu đã lưu). */
export const PALACE_IDS = ['ty_bottom', 'suu', 'dan', 'mao', 'thin', 'ty', 'ngo', 'mui', 'than', 'dau', 'tuat', 'hoi'] as const;

/** Vị trí trên lưới 4×4: [hàng, cột], tính từ 1. */
export const GRID_POSITION: readonly (readonly [number, number])[] = [
  [4, 3], [4, 2], [4, 1], [3, 1], [2, 1], [1, 1], [1, 2], [1, 3], [1, 4], [2, 4], [3, 4], [4, 4],
];

export const PALACE_TOPICS: Record<string, string> = {
  'Mệnh': 'Bản tính, khí chất và nền tảng cuộc đời',
  'Phụ Mẫu': 'Cha mẹ, bề trên và nền giáo dục',
  'Phúc Đức': 'Phúc phần dòng họ, đời sống tinh thần',
  'Điền Trạch': 'Nhà cửa, đất đai và nơi ở',
  'Quan Lộc': 'Công việc, học hành và sự nghiệp',
  'Nô Bộc': 'Bạn bè, cộng sự và người giúp việc',
  'Thiên Di': 'Đi lại, ra ngoài và môi trường xã hội',
  'Tật Ách': 'Sức khỏe và những điều cần giữ gìn',
  'Tài Bạch': 'Tiền bạc, cách kiếm và cách dùng',
  'Tử Tức': 'Con cái và thế hệ sau',
  'Phu Thê': 'Hôn nhân và người bạn đời',
  'Huynh Đệ': 'Anh chị em và quan hệ ngang hàng',
};

export const ELEMENTS: Element[] = ['kim', 'moc', 'thuy', 'hoa', 'tho'];
export const ELEMENT_LABEL: Record<Element, string> = {
  kim: 'Kim', moc: 'Mộc', thuy: 'Thủy', hoa: 'Hỏa', tho: 'Thổ',
};
export const STATUS_LABEL: Record<string, string> = {
  M: 'Miếu', V: 'Vượng', 'Đ': 'Đắc', B: 'Bình', H: 'Hãm',
};
export const HOA_NAMES = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa', 'Hóa Kỵ'] as const;

export const MIN_YEAR = 1900;
export const MAX_YEAR = 2100;
