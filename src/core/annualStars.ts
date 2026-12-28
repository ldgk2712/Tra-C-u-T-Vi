import type { Element, Star } from './types';

const LOC_TON = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];
/** Khôi, Việt theo can năm. Can Canh dùng Sửu/Mùi, khác bản mệnh (Ngọ/Dần): xem docs/QUY-TAC-TU-VI.md. */
const KHOI_VIET = [[1, 7], [0, 8], [11, 9], [11, 9], [1, 7], [0, 8], [1, 7], [6, 2], [3, 5], [3, 5]];
/** Thiên Mã theo nhóm tam hợp của chi năm (chi % 4). */
const THIEN_MA = [2, 11, 8, 5];

/** Sao lưu của một năm, kèm địa chi cung mà sao đóng. */
export function annualStars(
  yearStem: number,
  yearBranch: number,
  options?: { khoiVietCanh?: 'suu_mui' | 'ngo_dan' },
): { branch: number; star: Star }[] {
  const at = (branch: number, name: string, element: Element) => ({
    branch: ((branch % 12) + 12) % 12,
    star: { name, element, status: null },
  });
  const loc = LOC_TON[yearStem];
  const [khoi, viet] = yearStem === 6 && options?.khoiVietCanh === 'ngo_dan' ? [6, 2] : KHOI_VIET[yearStem];
  return [
    at(yearBranch, 'L.Thái Tuế', 'hoa'),
    at(yearBranch + 2, 'L.Tang Môn', 'moc'),
    at(yearBranch + 8, 'L.Bạch Hổ', 'kim'),
    at(6 - yearBranch, 'L.Thiên Khốc', 'thuy'),
    at(6 + yearBranch, 'L.Thiên Hư', 'thuy'),
    at(loc, 'L.Lộc Tồn', 'tho'),
    at(loc + 1, 'L.Kình Dương', 'kim'),
    at(loc - 1, 'L.Đà La', 'kim'),
    at(khoi, 'L.Thiên Khôi', 'hoa'),
    at(viet, 'L.Thiên Việt', 'hoa'),
    at(THIEN_MA[yearBranch % 4], 'L.Thiên Mã', 'hoa'),
  ];
}
