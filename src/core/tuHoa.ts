import type { Chart, Palace } from './types';
import { HOA_NAMES } from './constants';

export interface HoaTargets { loc: string; quyen: string; khoa: string; ky: string }

export const TU_HOA_BY_STEM: Record<string, HoaTargets> = {
  'Giáp': { loc: 'Liêm Trinh', quyen: 'Phá Quân', khoa: 'Vũ Khúc', ky: 'Thái Dương' },
  'Ất': { loc: 'Thiên Cơ', quyen: 'Thiên Lương', khoa: 'Tử Vi', ky: 'Thái Âm' },
  'Bính': { loc: 'Thiên Đồng', quyen: 'Thiên Cơ', khoa: 'Văn Xương', ky: 'Liêm Trinh' },
  'Đinh': { loc: 'Thái Âm', quyen: 'Thiên Đồng', khoa: 'Thiên Cơ', ky: 'Cự Môn' },
  'Mậu': { loc: 'Tham Lang', quyen: 'Thái Âm', khoa: 'Hữu Bật', ky: 'Thiên Cơ' },
  'Kỷ': { loc: 'Vũ Khúc', quyen: 'Tham Lang', khoa: 'Thiên Lương', ky: 'Văn Khúc' },
  'Canh': { loc: 'Thái Dương', quyen: 'Vũ Khúc', khoa: 'Thái Âm', ky: 'Thiên Đồng' },
  'Tân': { loc: 'Cự Môn', quyen: 'Thái Dương', khoa: 'Văn Khúc', ky: 'Văn Xương' },
  'Nhâm': { loc: 'Thiên Lương', quyen: 'Tử Vi', khoa: 'Tả Phù', ky: 'Vũ Khúc' },
  'Quý': { loc: 'Phá Quân', quyen: 'Cự Môn', khoa: 'Thái Âm', ky: 'Tham Lang' }
};

export interface HoaLink { hoa: (typeof HOA_NAMES)[number]; star: string; palace: Palace }

/** Tứ Hóa theo một thiên can: hóa nào, đi theo sao nào, sao đó đóng ở cung nào. */
export function hoaLinks(chart: Chart, stem: string): HoaLink[] {
  const targets = TU_HOA_BY_STEM[stem];
  if (!targets) return [];
  return ([targets.loc, targets.quyen, targets.khoa, targets.ky]).flatMap((star, i) => {
    const palace = chart.palaces.find((p) => [...p.mainStars, ...p.goodStars].some((s) => s.name === star));
    return palace ? [{ hoa: HOA_NAMES[i], star, palace }] : [];
  });
}

/** Tứ Hóa bản mệnh, theo can năm sinh. */
export const natalHoa = (chart: Chart) => hoaLinks(chart, chart.info.yearCanChi.split(' ')[0]);
