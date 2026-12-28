/**
 * Clean-room Vietnamese Nam Phái Tử Vi reference oracle.
 *
 * Strictly zero imports from `tuvi-neo`, `@dqcai/vn-lunar`, `iztro`, or `src/`.
 * Uses only `./astronomicalVnLunar.ts` (`timeZone = 7`) for calendar math.
 *
 * Rules follow *Tử Vi Đẩu Số Tân Biên* (Vân Đằng Thái Thứ Lang) and classic
 * Vietnamese Nam Phái formulas. Known school/software variants (Lưu Hà for
 * Đinh/Mậu/Canh/Tân, Chủ Mệnh at Mão/Dậu, Khôi/Việt for Canh, Nhâm Hóa Khoa,
 * leap-month handling) are explicitly documented and flagged via exports.
 */

import {
  EARTHLY_BRANCHES,
  HEAVENLY_STEMS,
  convertSolar2Lunar,
  getDayCanChi,
  getHourCanChi,
  getMonthCanChi,
  getYearCanChi,
  type CanChiResult,
  type LunarDateResult,
} from './astronomicalVnLunar.ts';

export type Gender = 'male' | 'female';
export type Element = 'Kim' | 'Thủy' | 'Mộc' | 'Hỏa' | 'Thổ';
export type Brightness = 'M' | 'V' | 'Đ' | 'B' | 'H';
export type KhoiVietCanhVariant = 'ngo_dan' | 'suu_mui';
export type LeapMonthRule = 'keep' | 'split15' | 'next';

export interface StarPlacement {
  name: string;
  branch: number;
  brightness?: Brightness;
  group:
    | 'chinh_tinh'
    | 'thai_tue'
    | 'loc_ton'
    | 'trang_sinh'
    | 'luc_sat'
    | 'luc_cat'
    | 'tu_hoa'
    | 'phu_tinh';
}

export interface PalaceReference {
  branch: number;
  branchName: string;
  stemIndex: number;
  stemName: string;
  name: string;
  isMenh: boolean;
  isThan: boolean;
  isTuan: boolean;
  isTriet: boolean;
  daiVanStart: number;
  daiVanEnd: number;
  tieuHanBranchName: string;
  stars: StarPlacement[];
}

export interface LuuStarPlacement {
  name: string;
  branch: number;
  branchName: string;
}

export interface TuHoaEntry {
  hoa: 'Hóa Lộc' | 'Hóa Quyền' | 'Hóa Khoa' | 'Hóa Kỵ';
  star: string;
  branch: number;
}

export interface ReferenceChartInput {
  day: number;
  month: number;
  year: number;
  /** 0=Tý, 1=Sửu, 2=Dần, ..., 7=Mùi, ..., 11=Hợi. */
  hourBranch: number;
  gender: Gender;
  timeZone?: number;
  /** Optional viewing lunar year for Tiểu Hạn and 11 Sao Lưu. */
  viewYear?: number;
  /** Khôi/Việt placement rule for Canh stem (both natal and lưu). Default: `'ngo_dan'`. */
  khoiVietCanhVariant?: KhoiVietCanhVariant;
  /** How lunar leap months are mapped to effective month (1..12). Default: `'keep'`. */
  leapMonthRule?: LeapMonthRule;
}

export interface ReferenceChart {
  input: {
    day: number;
    month: number;
    year: number;
    hourBranch: number;
    gender: Gender;
    timeZone: number;
    khoiVietCanhVariant: KhoiVietCanhVariant;
    leapMonthRule: LeapMonthRule;
  };
  lunar: LunarDateResult;
  effectiveMonth: number;
  yearCanChi: CanChiResult;
  monthCanChi: CanChiResult;
  dayCanChi: CanChiResult;
  hourCanChi: CanChiResult;
  palaceStems: number[];
  amDuong: 'Dương Nam' | 'Âm Nam' | 'Dương Nữ' | 'Âm Nữ';
  amDuongLy: 'Âm Dương Thuận Lý' | 'Âm Dương Nghịch Lý';
  isThuan: boolean;
  menhNapAm: string;
  menhElement: Element;
  cucNapAm: string;
  cucElement: Element;
  cucNumber: 2 | 3 | 4 | 5 | 6;
  cucName: string;
  cucMenhRelation:
    | 'Cục Mệnh Tỷ Hòa'
    | 'Cục Sinh Mệnh'
    | 'Mệnh Sinh Cục'
    | 'Cục Khắc Mệnh'
    | 'Mệnh Khắc Cục';
  menhBranch: number;
  thanBranch: number;
  thanPalaceName: string;
  tuViBranch: number;
  thienPhuBranch: number;
  locTonBranch: number;
  chuMenh: string;
  chuThan: string;
  tuan: [number, number];
  triet: [number, number];
  tuHoa: TuHoaEntry[];
  starBranches: Record<string, number>;
  starBrightness: Record<string, Brightness>;
  palaces: PalaceReference[];
  daiVan: Array<{ branch: number; palaceName: string; startAge: number; endAge: number }>;
  tieuHanStartBranch: number;
  tieuHanForViewYear?: { viewYear: number; nominalAge: number; branch: number; palaceName: string };
  saoLuu?: LuuStarPlacement[];
  notes: {
    luuHaTanBienVsVariants: typeof LUU_HA_KNOWN_VARIANTS;
    chuMenhMaoDau: string;
    nhamHoaKhoa: string;
  };
}

/** Euclidean modulo in `[0, m)`. */
function mod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

/** Sexagenary cycle index `0..59` solved via Chinese Remainder Theorem. */
export function sexagenaryIndex(stem: number, branch: number): number {
  return mod(6 * mod(stem, 10) - 5 * mod(branch, 12), 60);
}

/**
 * Algebraic Lục Thập Hoa Giáp Nạp Âm element formula (zero 60-item lookup array):
 *   stemWeight:   Giáp/Ất=1, Bính/Đinh=2, Mậu/Kỷ=3, Canh/Tân=4, Nhâm/Quý=5
 *   branchWeight: Tý/Sửu/Ngọ/Mùi=0, Dần/Mão/Thân/Dậu=1, Thìn/Tỵ/Tuất/Hợi=2
 *   code = ((stemWeight + branchWeight - 1) % 5) + 1
 *   1 -> Kim, 2 -> Thủy, 3 -> Hỏa, 4 -> Thổ, 5 -> Mộc
 */
export function getNapAmElement(stem: number, branch: number): Element {
  const s = mod(stem, 10);
  const b = mod(branch, 12);
  const stemWeight = Math.floor(s / 2) + 1;
  const branchWeight = Math.floor((b % 6) / 2);
  const code = ((stemWeight + branchWeight - 1) % 5) + 1;
  switch (code) {
    case 1:
      return 'Kim';
    case 2:
      return 'Thủy';
    case 3:
      return 'Hỏa';
    case 4:
      return 'Thổ';
    default:
      return 'Mộc';
  }
}

/** 30 poetic classical Nạp Âm names (one per 2-year sexagenary pair). */
const NAP_AM_NAMES: readonly string[] = [
  'Hải Trung Kim',
  'Lô Trung Hỏa',
  'Đại Lâm Mộc',
  'Lộ Bàng Thổ',
  'Kiếm Phong Kim',
  'Sơn Đầu Hỏa',
  'Giản Hạ Thủy',
  'Thành Đầu Thổ',
  'Bạch Lạp Kim',
  'Dương Liễu Mộc',
  'Tuyền Trung Thủy',
  'Ốc Thượng Thổ',
  'Tích Lịch Hỏa',
  'Tùng Bách Mộc',
  'Trường Lưu Thủy',
  'Sa Trung Kim',
  'Sơn Hạ Hỏa',
  'Bình Địa Mộc',
  'Bích Thượng Thổ',
  'Kim Bạc Kim',
  'Phú Đăng Hỏa',
  'Thiên Hà Thủy',
  'Đại Trạch Thổ',
  'Thoa Xuyến Kim',
  'Tang Đố Mộc',
  'Đại Khê Thủy',
  'Sa Trung Thổ',
  'Thiên Thượng Hỏa',
  'Thạch Lựu Mộc',
  'Đại Hải Thủy',
];

export function getNapAmName(stem: number, branch: number): string {
  return NAP_AM_NAMES[sexagenaryIndex(stem, branch) >> 1];
}

const CUC_BY_ELEMENT: Record<Element, { number: 2 | 3 | 4 | 5 | 6; name: string }> = {
  Thủy: { number: 2, name: 'Thủy Nhị Cục' },
  Mộc: { number: 3, name: 'Mộc Tam Cục' },
  Kim: { number: 4, name: 'Kim Tứ Cục' },
  Thổ: { number: 5, name: 'Thổ Ngũ Cục' },
  Hỏa: { number: 6, name: 'Hỏa Lục Cục' },
};

const ELEMENT_SINH_NEXT: Record<Element, Element> = {
  Kim: 'Thủy',
  Thủy: 'Mộc',
  Mộc: 'Hỏa',
  Hỏa: 'Thổ',
  Thổ: 'Kim',
};

const ELEMENT_KHAC_NEXT: Record<Element, Element> = {
  Kim: 'Mộc',
  Mộc: 'Thổ',
  Thổ: 'Thủy',
  Thủy: 'Hỏa',
  Hỏa: 'Kim',
};

function getCucMenhRelation(
  cucEl: Element,
  menhEl: Element,
): ReferenceChart['cucMenhRelation'] {
  if (cucEl === menhEl) return 'Cục Mệnh Tỷ Hòa';
  if (ELEMENT_SINH_NEXT[cucEl] === menhEl) return 'Cục Sinh Mệnh';
  if (ELEMENT_SINH_NEXT[menhEl] === cucEl) return 'Mệnh Sinh Cục';
  if (ELEMENT_KHAC_NEXT[cucEl] === menhEl) return 'Cục Khắc Mệnh';
  return 'Mệnh Khắc Cục';
}

/** 12 palace names going clockwise (+1 branch index) starting from Mệnh. */
const PALACE_NAMES: readonly string[] = [
  'Mệnh',
  'Phụ Mẫu',
  'Phúc Đức',
  'Điền Trạch',
  'Quan Lộc',
  'Nô Bộc',
  'Thiên Di',
  'Tật Ách',
  'Tài Bạch',
  'Tử Tức',
  'Phu Thê',
  'Huynh Đệ',
];

const VONG_THAI_TUE: readonly string[] = [
  'Thái Tuế',
  'Thiếu Dương',
  'Tang Môn',
  'Thiếu Âm',
  'Quan Phù',
  'Tử Phù',
  'Tuế Phá',
  'Long Đức',
  'Bạch Hổ',
  'Phúc Đức',
  'Điếu Khách',
  'Trực Phù',
];

const VONG_BAC_SI: readonly string[] = [
  'Bác Sĩ',
  'Lực Sĩ',
  'Thanh Long',
  'Tiểu Hao',
  'Tướng Quân',
  'Tấu Thư',
  'Phi Liêm',
  'Hỷ Thần',
  'Bệnh Phù',
  'Đại Hao',
  'Phục Binh',
  'Quan Phủ',
];

const VONG_TRANG_SINH: readonly string[] = [
  'Tràng Sinh',
  'Mộc Dục',
  'Quan Đới',
  'Lâm Quan',
  'Đế Vượng',
  'Suy',
  'Bệnh',
  'Tử',
  'Mộ',
  'Tuyệt',
  'Thai',
  'Dưỡng',
];

const TRANG_SINH_START_BY_ELEMENT: Record<Element, number> = {
  Thủy: 8, // Thân
  Thổ: 8, // Thân
  Mộc: 11, // Hợi
  Kim: 5, // Tỵ
  Hỏa: 2, // Dần
};

/**
 * 14 Chính Tinh brightness (`M`/`V`/`Đ`/`B`/`H`) indexed by branch `0=Tý … 11=Hợi`,
 * per *Tử Vi Đẩu Số Tân Biên* (Vân Đằng Thái Thứ Lang).
 */
const CHINH_TINH_BRIGHTNESS: Record<string, readonly Brightness[]> = {
  'Tử Vi': ['B', 'Đ', 'M', 'B', 'V', 'M', 'M', 'Đ', 'M', 'B', 'V', 'B'],
  'Thiên Cơ': ['Đ', 'Đ', 'H', 'M', 'M', 'V', 'Đ', 'Đ', 'V', 'M', 'M', 'H'],
  'Thái Dương': ['H', 'Đ', 'V', 'V', 'V', 'M', 'M', 'Đ', 'H', 'H', 'H', 'H'],
  'Vũ Khúc': ['V', 'M', 'V', 'Đ', 'M', 'H', 'V', 'M', 'V', 'Đ', 'M', 'H'],
  'Thiên Đồng': ['V', 'H', 'M', 'Đ', 'H', 'Đ', 'H', 'H', 'M', 'H', 'H', 'Đ'],
  'Liêm Trinh': ['V', 'Đ', 'V', 'H', 'M', 'H', 'V', 'Đ', 'V', 'H', 'M', 'H'],
  'Thiên Phủ': ['M', 'B', 'M', 'B', 'V', 'Đ', 'M', 'Đ', 'M', 'B', 'V', 'Đ'],
  'Thái Âm': ['V', 'Đ', 'H', 'H', 'H', 'H', 'H', 'Đ', 'V', 'M', 'M', 'M'],
  'Tham Lang': ['H', 'M', 'Đ', 'H', 'V', 'H', 'H', 'M', 'Đ', 'H', 'V', 'H'],
  'Cự Môn': ['V', 'H', 'V', 'M', 'H', 'H', 'V', 'H', 'Đ', 'M', 'H', 'Đ'],
  'Thiên Tướng': ['V', 'Đ', 'M', 'H', 'V', 'Đ', 'V', 'Đ', 'M', 'H', 'V', 'Đ'],
  'Thiên Lương': ['V', 'Đ', 'V', 'V', 'M', 'H', 'M', 'Đ', 'V', 'H', 'M', 'H'],
  'Thất Sát': ['M', 'Đ', 'M', 'H', 'H', 'V', 'M', 'Đ', 'M', 'H', 'H', 'V'],
  'Phá Quân': ['M', 'V', 'H', 'H', 'Đ', 'H', 'M', 'V', 'H', 'H', 'Đ', 'H'],
};

/** Lộc Tồn branch by year stem `0=Giáp … 9=Quý`. */
export const LOC_TON_BY_STEM: readonly number[] = [2, 3, 5, 6, 5, 6, 8, 9, 11, 0];

/** Thiên Quan branch by year stem `0=Giáp … 9=Quý`. */
export const THIEN_QUAN_BY_STEM: readonly number[] = [7, 4, 5, 2, 3, 9, 11, 9, 10, 6];

/** Thiên Phúc branch by year stem `0=Giáp … 9=Quý`. */
export const THIEN_PHUC_BY_STEM: readonly number[] = [9, 8, 0, 11, 3, 2, 6, 5, 6, 5];

/** Thiên Trù branch by year stem `0=Giáp … 9=Quý`. */
export const THIEN_TRU_BY_STEM: readonly number[] = [5, 6, 0, 5, 6, 8, 2, 6, 9, 10];

/**
 * Lưu Hà branch by year stem per *Tử Vi Đẩu Số Tân Biên* (Vân Đằng Thái Thứ Lang):
 *   Giáp→Dậu(9), Ất→Tuất(10), Bính→Mùi(7), Đinh→Thìn(4), Mậu→Tỵ(5),
 *   Kỷ→Ngọ(6), Canh→Thân(8), Tân→Mão(3), Nhâm→Hợi(11), Quý→Dần(2).
 */
export const LUU_HA_TAN_BIEN: readonly number[] = [9, 10, 7, 4, 5, 6, 8, 3, 11, 2];

/**
 * Documented discrepancies between *Tử Vi Đẩu Số Tân Biên* and common
 * software / *tuvi-neo* / *Toàn Thư* variants for Lưu Hà.
 */
export const LUU_HA_KNOWN_VARIANTS = {
  Đinh: { tanBien: 4, tanBienName: 'Thìn', otherSoftwareVariants: [8], note: 'Thìn vs Thân' },
  Mậu: { tanBien: 5, tanBienName: 'Tỵ', otherSoftwareVariants: [0], note: 'Tỵ vs Tý' },
  Canh: { tanBien: 8, tanBienName: 'Thân', otherSoftwareVariants: [3, 4], note: 'Thân vs Mão/Thìn' },
  Tân: { tanBien: 3, tanBienName: 'Mão', otherSoftwareVariants: [4, 5], note: 'Mão vs Thìn/Tỵ' },
} as const;

/** Nam phái Tứ Hóa table per *Tử Vi Đẩu Số Tân Biên* (`[Lộc, Quyền, Khoa, Kỵ]`). */
export const TU_HOA_NAM_PHAI: readonly [string, string, string, string][] = [
  ['Liêm Trinh', 'Phá Quân', 'Vũ Khúc', 'Thái Dương'], // Giáp
  ['Thiên Cơ', 'Thiên Lương', 'Tử Vi', 'Thái Âm'], // Ất
  ['Thiên Đồng', 'Thiên Cơ', 'Văn Xương', 'Liêm Trinh'], // Bính
  ['Thái Âm', 'Thiên Đồng', 'Thiên Cơ', 'Cự Môn'], // Đinh
  ['Tham Lang', 'Thái Âm', 'Hữu Bật', 'Thiên Cơ'], // Mậu
  ['Vũ Khúc', 'Tham Lang', 'Thiên Lương', 'Văn Khúc'], // Kỷ
  ['Thái Dương', 'Vũ Khúc', 'Thái Âm', 'Thiên Đồng'], // Canh
  ['Cự Môn', 'Thái Dương', 'Văn Khúc', 'Văn Xương'], // Tân
  ['Thiên Lương', 'Tử Vi', 'Tả Phù', 'Vũ Khúc'], // Nhâm (note: Bắc phái/iztro often uses Thiên Phủ)
  ['Phá Quân', 'Cự Môn', 'Thái Âm', 'Tham Lang'], // Quý
];

/**
 * Thiên Khôi / Thiên Việt by year stem.
 * Nam phái *Tân Biên* sets Canh -> Khôi Ngọ(6), Việt Dần(2).
 * Alternative (`'suu_mui'`) sets Canh -> Khôi Sửu(1), Việt Mùi(7).
 */
export function getKhoiViet(
  stem: number,
  canhVariant: KhoiVietCanhVariant = 'ngo_dan',
): { khoi: number; viet: number } {
  const s = mod(stem, 10);
  const table: readonly [number, number][] = [
    [1, 7], // Giáp: Sửu, Mùi
    [0, 8], // Ất: Tý, Thân
    [11, 9], // Bính: Hợi, Dậu
    [11, 9], // Đinh: Hợi, Dậu
    [1, 7], // Mậu: Sửu, Mùi
    [0, 8], // Kỷ: Tý, Thân
    canhVariant === 'suu_mui' ? [1, 7] : [6, 2], // Canh
    [6, 2], // Tân: Ngọ, Dần
    [3, 5], // Nhâm: Mão, Tỵ
    [3, 5], // Quý: Mão, Tỵ
  ];
  const [khoi, viet] = table[s];
  return { khoi, viet };
}

/** Thiên Mã by `branch % 4` (0=Thân/Tý/Thìn, 1=Tỵ/Dậu/Sửu, 2=Dần/Ngọ/Tuất, 3=Hợi/Mão/Mùi). */
const THIEN_MA_BY_MOD4: readonly number[] = [2, 11, 8, 5];

/** Đào Hoa by `branch % 4`. */
const DAO_HOA_BY_MOD4: readonly number[] = [9, 6, 3, 0];

/** Kiếp Sát by `branch % 4`. */
const KIEP_SAT_BY_MOD4: readonly number[] = [5, 2, 11, 8];

/** Hoa Cái by `branch % 4`. */
const HOA_CAI_BY_MOD4: readonly number[] = [4, 1, 10, 7];

/** Phá Toái by `branch % 3` (0=Tý/Mão/Ngọ/Dậu -> Tỵ, 1=Tứ Mộ -> Sửu, 2=Tứ Sinh -> Dậu). */
const PHA_TOAI_BY_MOD3: readonly number[] = [5, 1, 9];

/** Tiểu Hạn starting branch (age 1) by `yearBranch % 4`. */
const TIEU_HAN_START_BY_MOD4: readonly number[] = [10, 7, 4, 1];

/**
 * Hỏa Tinh & Linh Tinh starting branches (hour Tý) by `yearBranch % 4`:
 *   0 (Thân/Tý/Thìn): Hỏa Dần(2), Linh Tuất(10)
 *   1 (Tỵ/Dậu/Sửu):   Hỏa Mão(3), Linh Tuất(10)
 *   2 (Dần/Ngọ/Tuất): Hỏa Sửu(1), Linh Mão(3)
 *   3 (Hợi/Mão/Mùi):  Hỏa Dậu(9), Linh Tuất(10)
 */
const HOA_START_BY_MOD4: readonly number[] = [2, 3, 1, 9];
const LINH_START_BY_MOD4: readonly number[] = [10, 10, 3, 10];

/**
 * Chủ Mệnh by year branch.
 * NOTE: Per current project convention, Mão(3) and Dậu(9) use `'Văn Xương'`.
 * Classical *Tử Vi Đẩu Số Tân Biên* prints `'Văn Khúc'` for Mão/Dậu.
 */
const CHU_MENH_BY_BRANCH: readonly string[] = [
  'Tham Lang', // Tý
  'Cự Môn', // Sửu
  'Lộc Tồn', // Dần
  'Văn Xương', // Mão (classic Tân Biên: Văn Khúc)
  'Liêm Trinh', // Thìn
  'Vũ Khúc', // Tỵ
  'Phá Quân', // Ngọ
  'Vũ Khúc', // Mùi
  'Liêm Trinh', // Thân
  'Văn Xương', // Dậu (classic Tân Biên: Văn Khúc)
  'Lộc Tồn', // Tuất
  'Cự Môn', // Hợi
];

/** Chủ Thân by year branch. */
const CHU_THAN_BY_BRANCH: readonly string[] = [
  'Linh Tinh', // Tý
  'Thiên Tướng', // Sửu
  'Thiên Lương', // Dần
  'Thiên Đồng', // Mão
  'Văn Xương', // Thìn
  'Thiên Cơ', // Tỵ
  'Hỏa Tinh', // Ngọ
  'Thiên Tướng', // Mùi
  'Thiên Lương', // Thân
  'Thiên Đồng', // Dậu
  'Văn Xương', // Tuất
  'Thiên Cơ', // Hợi
];

function isIn(branch: number, branches: readonly number[]): boolean {
  return branches.includes(mod(branch, 12));
}

/** Secondary star brightness rules per *Tử Vi Đẩu Số Tân Biên*. */
function getSecondaryBrightness(name: string, branch: number): Brightness | undefined {
  const b = mod(branch, 12);
  switch (name) {
    case 'Kình Dương':
    case 'Đà La':
      // Đà La (and Kình Dương) are 'Đ' STRICTLY at Tứ Mộ [Sửu, Thìn, Mùi, Tuất], 'H' elsewhere.
      return isIn(b, [1, 4, 7, 10]) ? 'Đ' : 'H';
    case 'Địa Kiếp':
    case 'Địa Không':
      return isIn(b, [2, 5, 8, 11]) ? 'Đ' : 'H';
    case 'Hỏa Tinh':
    case 'Linh Tinh':
      // Tân Biên: Đắc at Dần, Mão, Thìn, Tỵ, Ngọ (some editions also include Mùi or Tuất).
      return isIn(b, [2, 3, 4, 5, 6]) ? 'Đ' : 'H';
    case 'Văn Xương':
    case 'Văn Khúc':
      // Tân Biên: Đắc at Sửu, Thìn, Tỵ, Mùi, Dậu, Tuất, Hợi.
      return isIn(b, [1, 4, 5, 7, 9, 10, 11]) ? 'Đ' : 'H';
    case 'Tang Môn':
    case 'Bạch Hổ':
    case 'Đại Hao':
    case 'Tiểu Hao':
    case 'Thiên Hình':
      return isIn(b, [2, 3, 8, 9]) ? 'Đ' : 'H';
    case 'Thiên Khốc':
    case 'Thiên Hư':
      return isIn(b, [0, 1, 3, 6, 7, 9]) ? 'Đ' : 'H';
    case 'Thiên Riêu':
      return isIn(b, [2, 3, 9, 10]) ? 'Đ' : 'H';
    default:
      return undefined;
  }
}

/**
 * Compute Tuần Trung Không Vong pair `[t1, t2]` for `(yearStem, yearBranch)`.
 * Example: Giáp Tý (0,0) → [10, 11] (Tuất, Hợi); Giáp Tuất (0,10) → [8, 9] (Thân, Dậu).
 */
export function getTuan(yearStem: number, yearBranch: number): [number, number] {
  const t1 = mod(yearBranch - yearStem + 10, 12);
  return [t1, mod(t1 + 1, 12)];
}

/**
 * Compute Triệt Lộ Không Vong pair `[tr1, tr2]` for `yearStem`.
 * Giáp/Kỷ→Thân/Dậu, Ất/Canh→Ngọ/Mùi, Bính/Tân→Thìn/Tỵ, Đinh/Nhâm→Dần/Mão, Mậu/Quý→Tý/Sửu.
 */
export function getTriet(yearStem: number): [number, number] {
  const tr1 = mod(8 - 2 * mod(yearStem, 5), 12);
  return [tr1, mod(tr1 + 1, 12)];
}

/** Algebraic Tử Vi placement (0-indexed branch, Dần=2). */
export function getTuViBranch(lunarDay: number, cucNumber: 2 | 3 | 4 | 5 | 6): number {
  const q = Math.ceil(lunarDay / cucNumber);
  const diff = q * cucNumber - lunarDay;
  const base = 2 + (q - 1);
  return diff % 2 === 0 ? mod(base + diff, 12) : mod(base - diff, 12);
}

/** Reflection of Tử Vi across the Dần–Thân axis (`(4 - tuVi + 12) % 12`). */
export function getThienPhuBranch(tuViBranch: number): number {
  return mod(4 - tuViBranch, 12);
}

/** Compute the 11 Lưu Niên stars for a viewing lunar year. */
export function getSaoLuu(
  viewYear: number,
  khoiVietCanhVariant: KhoiVietCanhVariant = 'ngo_dan',
): LuuStarPlacement[] {
  const viewCanChi = getYearCanChi(viewYear);
  const vs = viewCanChi.stemIndex;
  const vb = viewCanChi.branchIndex;
  const luuLocTon = LOC_TON_BY_STEM[vs];
  const { khoi: luuKhoi, viet: luuViet } = getKhoiViet(vs, khoiVietCanhVariant);

  const items: Array<[string, number]> = [
    ['Lưu Thái Tuế', vb],
    ['Lưu Tang Môn', mod(vb + 2, 12)],
    ['Lưu Bạch Hổ', mod(vb + 8, 12)], // đối cung Lưu Tang Môn
    ['Lưu Thiên Khốc', mod(6 - vb, 12)],
    ['Lưu Thiên Hư', mod(6 + vb, 12)],
    ['Lưu Thiên Mã', THIEN_MA_BY_MOD4[vb % 4]],
    ['Lưu Lộc Tồn', luuLocTon],
    ['Lưu Kình Dương', mod(luuLocTon + 1, 12)],
    ['Lưu Đà La', mod(luuLocTon - 1, 12)],
    ['Lưu Thiên Khôi', luuKhoi],
    ['Lưu Thiên Việt', luuViet],
  ];

  return items.map(([name, branch]) => ({
    name,
    branch,
    branchName: EARTHLY_BRANCHES[branch],
  }));
}

/**
 * Build a complete clean-room Vietnamese Nam Phái Tử Vi reference chart
 * from a solar birth date, 0-indexed double-hour branch, and gender.
 */
export function buildReferenceChart(input: ReferenceChartInput): ReferenceChart {
  const timeZone = input.timeZone ?? 7;
  const khoiVietCanhVariant: KhoiVietCanhVariant = input.khoiVietCanhVariant ?? 'ngo_dan';
  const leapMonthRule: LeapMonthRule = input.leapMonthRule ?? 'keep';
  const hourBranch = mod(input.hourBranch, 12);

  const lunar = convertSolar2Lunar(input.day, input.month, input.year, timeZone);
  let effectiveMonth = lunar.month;
  if (lunar.leap) {
    if (leapMonthRule === 'next') {
      effectiveMonth = (lunar.month % 12) + 1;
    } else if (leapMonthRule === 'split15' && lunar.day > 15) {
      effectiveMonth = (lunar.month % 12) + 1;
    }
  }

  const yearCanChi = getYearCanChi(lunar.year);
  const monthCanChi = getMonthCanChi(lunar.year, effectiveMonth);
  const dayCanChi = getDayCanChi(lunar.jd);
  const hourCanChi = getHourCanChi(dayCanChi.stemIndex, hourBranch);

  const ys = yearCanChi.stemIndex;
  const yb = yearCanChi.branchIndex;

  // Palace stems via Ngũ Hổ Độn starting at Dần (branch = 2).
  const danStem = mod(ys * 2 + 2, 10);
  const palaceStems: number[] = Array.from({ length: 12 }, (_, b) =>
    mod(danStem + mod(b - 2, 12), 10),
  );

  const isYangYear = ys % 2 === 0;
  const isMale = input.gender === 'male';
  const amDuong: ReferenceChart['amDuong'] = isYangYear
    ? isMale
      ? 'Dương Nam'
      : 'Dương Nữ'
    : isMale
      ? 'Âm Nam'
      : 'Âm Nữ';
  const isThuan = (isYangYear && isMale) || (!isYangYear && !isMale);

  const menhBranch = mod(2 + (effectiveMonth - 1) - hourBranch, 12);
  const thanBranch = mod(2 + (effectiveMonth - 1) + hourBranch, 12);

  const amDuongLy: ReferenceChart['amDuongLy'] =
    (ys % 2) === (menhBranch % 2) ? 'Âm Dương Thuận Lý' : 'Âm Dương Nghịch Lý';

  const menhElement = getNapAmElement(ys, yb);
  const menhNapAm = getNapAmName(ys, yb);

  const menhPalaceStem = palaceStems[menhBranch];
  const cucElement = getNapAmElement(menhPalaceStem, menhBranch);
  const cucNapAm = getNapAmName(menhPalaceStem, menhBranch);
  const { number: cucNumber, name: cucName } = CUC_BY_ELEMENT[cucElement];
  const cucMenhRelation = getCucMenhRelation(cucElement, menhElement);

  const tuViBranch = getTuViBranch(lunar.day, cucNumber);
  const thienPhuBranch = getThienPhuBranch(tuViBranch);

  const palaceNameByBranch: string[] = Array.from({ length: 12 }, () => '');
  for (let i = 0; i < 12; i++) {
    palaceNameByBranch[mod(menhBranch + i, 12)] = PALACE_NAMES[i];
  }

  const starsByBranch: StarPlacement[][] = Array.from({ length: 12 }, () => []);
  const starBranches: Record<string, number> = {};
  const starBrightness: Record<string, Brightness> = {};

  const place = (
    name: string,
    branch: number,
    group: StarPlacement['group'],
    brightness?: Brightness,
  ) => {
    const b = mod(branch, 12);
    const resolvedBrightness = brightness ?? getSecondaryBrightness(name, b);
    starsByBranch[b].push({ name, branch: b, brightness: resolvedBrightness, group });
    starBranches[name] = b;
    if (resolvedBrightness !== undefined) {
      starBrightness[name] = resolvedBrightness;
    }
  };

  // 14 Chính Tinh (Tử Vi group CCW, Thiên Phủ group CW).
  const chinhTinhPositions: Array<[string, number]> = [
    ['Tử Vi', tuViBranch],
    ['Thiên Cơ', tuViBranch - 1],
    ['Thái Dương', tuViBranch - 3],
    ['Vũ Khúc', tuViBranch - 4],
    ['Thiên Đồng', tuViBranch - 5],
    ['Liêm Trinh', tuViBranch - 8],
    ['Thiên Phủ', thienPhuBranch],
    ['Thái Âm', thienPhuBranch + 1],
    ['Tham Lang', thienPhuBranch + 2],
    ['Cự Môn', thienPhuBranch + 3],
    ['Thiên Tướng', thienPhuBranch + 4],
    ['Thiên Lương', thienPhuBranch + 5],
    ['Thất Sát', thienPhuBranch + 6],
    ['Phá Quân', thienPhuBranch + 10],
  ];
  for (const [name, rawBranch] of chinhTinhPositions) {
    const b = mod(rawBranch, 12);
    place(name, b, 'chinh_tinh', CHINH_TINH_BRIGHTNESS[name][b]);
  }

  // Vòng Thái Tuế (12 stars, CW from yearBranch).
  for (let i = 0; i < 12; i++) {
    place(VONG_THAI_TUE[i], yb + i, 'thai_tue');
  }

  // Lộc Tồn & Vòng Bác Sĩ (12 stars starting at Lộc Tồn, direction isThuan).
  const locTonBranch = LOC_TON_BY_STEM[ys];
  place('Lộc Tồn', locTonBranch, 'loc_ton');
  const dir = isThuan ? 1 : -1;
  for (let i = 0; i < 12; i++) {
    place(VONG_BAC_SI[i], locTonBranch + dir * i, 'loc_ton');
  }

  // Vòng Tràng Sinh (12 stages from cục element start, direction isThuan).
  const trangSinhStart = TRANG_SINH_START_BY_ELEMENT[cucElement];
  for (let i = 0; i < 12; i++) {
    place(VONG_TRANG_SINH[i], trangSinhStart + dir * i, 'trang_sinh');
  }

  // Lục Sát.
  place('Kình Dương', locTonBranch + 1, 'luc_sat');
  place('Đà La', locTonBranch - 1, 'luc_sat');
  place('Địa Kiếp', 11 + hourBranch, 'luc_sat');
  place('Địa Không', 11 - hourBranch, 'luc_sat');
  // Nam phái Hỏa Tinh & Linh Tinh: Dương Nam/Âm Nữ -> Hỏa thuận, Linh nghịch; opposite for Âm Nam/Dương Nữ.
  const hoaBranch = mod(HOA_START_BY_MOD4[yb % 4] + dir * hourBranch, 12);
  const linhBranch = mod(LINH_START_BY_MOD4[yb % 4] - dir * hourBranch, 12);
  place('Hỏa Tinh', hoaBranch, 'luc_sat');
  place('Linh Tinh', linhBranch, 'luc_sat');

  // Lục Cát.
  const vanXuong = mod(10 - hourBranch, 12);
  const vanKhuc = mod(4 + hourBranch, 12);
  const taPhu = mod(4 + effectiveMonth - 1, 12);
  const huuBat = mod(10 - (effectiveMonth - 1), 12);
  const { khoi: thienKhoi, viet: thienViet } = getKhoiViet(ys, khoiVietCanhVariant);
  place('Văn Xương', vanXuong, 'luc_cat');
  place('Văn Khúc', vanKhuc, 'luc_cat');
  place('Tả Phù', taPhu, 'luc_cat');
  place('Hữu Bật', huuBat, 'luc_cat');
  place('Thiên Khôi', thienKhoi, 'luc_cat');
  place('Thiên Việt', thienViet, 'luc_cat');

  // Secondary stars (Phụ Tinh).
  place('Ân Quang', vanXuong + lunar.day - 2, 'phu_tinh');
  place('Thiên Quý', vanKhuc - lunar.day + 2, 'phu_tinh');
  place('Tam Thai', taPhu + lunar.day - 1, 'phu_tinh');
  place('Bát Tọa', huuBat - lunar.day + 1, 'phu_tinh');
  place('Thai Phụ', vanKhuc + 2, 'phu_tinh');
  place('Phong Cáo', vanKhuc - 2, 'phu_tinh');
  place('Long Trì', 4 + yb, 'phu_tinh');
  const phuongCac = mod(10 - yb, 12);
  place('Phượng Các', phuongCac, 'phu_tinh');
  place('Giải Thần', phuongCac, 'phu_tinh');
  place('Thiên Khốc', 6 - yb, 'phu_tinh');
  place('Thiên Hư', 6 + yb, 'phu_tinh');
  place('Thiên Đức', 9 + yb, 'phu_tinh');
  place('Nguyệt Đức', 5 + yb, 'phu_tinh');
  place('Thiên Hình', 9 + effectiveMonth - 1, 'phu_tinh');
  const thienRieu = mod(1 + effectiveMonth - 1, 12);
  place('Thiên Riêu', thienRieu, 'phu_tinh');
  place('Thiên Y', thienRieu, 'phu_tinh');
  place('Quốc Ấn', locTonBranch + 8, 'phu_tinh');
  place('Đường Phù', locTonBranch - 7, 'phu_tinh');
  place('Đào Hoa', DAO_HOA_BY_MOD4[yb % 4], 'phu_tinh');
  const hongLoan = mod(3 - yb, 12);
  place('Hồng Loan', hongLoan, 'phu_tinh');
  place('Thiên Hỷ', hongLoan + 6, 'phu_tinh');
  place('Thiên Giải', 8 + effectiveMonth - 1, 'phu_tinh');
  place('Địa Giải', 7 + effectiveMonth - 1, 'phu_tinh');
  place('Thiên Tài', menhBranch + yb, 'phu_tinh');
  place('Thiên Thọ', thanBranch + yb, 'phu_tinh');
  place('Thiên Thương', menhBranch + 5, 'phu_tinh'); // Nô Bộc
  place('Thiên Sứ', menhBranch + 7, 'phu_tinh'); // Tật Ách
  place('Thiên La', 4, 'phu_tinh'); // Thìn
  place('Địa Võng', 10, 'phu_tinh'); // Tuất

  const season = Math.floor(mod(yb + 1, 12) / 3);
  place('Cô Thần', 2 + season * 3, 'phu_tinh');
  place('Quả Tú', 10 + season * 3, 'phu_tinh');

  place('Thiên Mã', THIEN_MA_BY_MOD4[yb % 4], 'phu_tinh');
  place('Phá Toái', PHA_TOAI_BY_MOD3[yb % 3], 'phu_tinh');
  place('Thiên Quan', THIEN_QUAN_BY_STEM[ys], 'phu_tinh');
  place('Thiên Phúc', THIEN_PHUC_BY_STEM[ys], 'phu_tinh');
  place('Lưu Hà', LUU_HA_TAN_BIEN[ys], 'phu_tinh');
  place('Thiên Trù', THIEN_TRU_BY_STEM[ys], 'phu_tinh');
  place('Kiếp Sát', KIEP_SAT_BY_MOD4[yb % 4], 'phu_tinh');
  place('Hoa Cái', HOA_CAI_BY_MOD4[yb % 4], 'phu_tinh');
  place('Lưu Niên Văn Tinh', locTonBranch + 3, 'phu_tinh');
  place('Đẩu Quân', yb - effectiveMonth + 1 + hourBranch, 'phu_tinh');
  place('Thiên Không', yb + 1, 'phu_tinh');

  // Tứ Hóa (Nam phái Thái Thứ Lang).
  const hoaLabels: readonly TuHoaEntry['hoa'][] = [
    'Hóa Lộc',
    'Hóa Quyền',
    'Hóa Khoa',
    'Hóa Kỵ',
  ];
  const hoaStars = TU_HOA_NAM_PHAI[ys];
  const tuHoa: TuHoaEntry[] = [];
  for (let i = 0; i < 4; i++) {
    const targetStar = hoaStars[i];
    const targetBranch = starBranches[targetStar];
    if (targetBranch === undefined) {
      throw new Error(`Tứ Hóa target star not placed: ${targetStar}`);
    }
    tuHoa.push({ hoa: hoaLabels[i], star: targetStar, branch: targetBranch });
    place(hoaLabels[i], targetBranch, 'tu_hoa');
  }

  // Tuần & Triệt.
  const tuan = getTuan(ys, yb);
  const triet = getTriet(ys);

  // Đại Vận (12 palaces starting at Mệnh, direction isThuan).
  const daiVan: ReferenceChart['daiVan'] = [];
  const daiVanByBranch: Array<{ startAge: number; endAge: number }> = Array.from(
    { length: 12 },
    () => ({ startAge: 0, endAge: 0 }),
  );
  for (let i = 0; i < 12; i++) {
    const b = mod(menhBranch + dir * i, 12);
    const startAge = cucNumber + 10 * i;
    const endAge = startAge + 9;
    daiVan.push({ branch: b, palaceName: palaceNameByBranch[b], startAge, endAge });
    daiVanByBranch[b] = { startAge, endAge };
  }

  // Tiểu Hạn (Nam thuận, Nữ nghịch from tam hợp tuổi starting branch).
  const tieuHanStartBranch = TIEU_HAN_START_BY_MOD4[yb % 4];
  const tieuHanDir = isMale ? 1 : -1;
  const tieuHanChiByBranch: string[] = Array.from({ length: 12 }, () => '');
  for (let i = 0; i < 12; i++) {
    const b = mod(tieuHanStartBranch + tieuHanDir * i, 12);
    tieuHanChiByBranch[b] = EARTHLY_BRANCHES[mod(yb + i, 12)];
  }

  let tieuHanForViewYear: ReferenceChart['tieuHanForViewYear'];
  let saoLuu: LuuStarPlacement[] | undefined;
  if (input.viewYear !== undefined) {
    const nominalAge = input.viewYear - lunar.year + 1;
    const branch = mod(tieuHanStartBranch + tieuHanDir * (nominalAge - 1), 12);
    tieuHanForViewYear = {
      viewYear: input.viewYear,
      nominalAge,
      branch,
      palaceName: palaceNameByBranch[branch],
    };
    saoLuu = getSaoLuu(input.viewYear, khoiVietCanhVariant);
  }

  const palaces: PalaceReference[] = Array.from({ length: 12 }, (_, branch) => ({
    branch,
    branchName: EARTHLY_BRANCHES[branch],
    stemIndex: palaceStems[branch],
    stemName: HEAVENLY_STEMS[palaceStems[branch]],
    name: palaceNameByBranch[branch],
    isMenh: branch === menhBranch,
    isThan: branch === thanBranch,
    isTuan: branch === tuan[0] || branch === tuan[1],
    isTriet: branch === triet[0] || branch === triet[1],
    daiVanStart: daiVanByBranch[branch].startAge,
    daiVanEnd: daiVanByBranch[branch].endAge,
    tieuHanBranchName: tieuHanChiByBranch[branch],
    stars: starsByBranch[branch],
  }));

  return {
    input: {
      day: input.day,
      month: input.month,
      year: input.year,
      hourBranch,
      gender: input.gender,
      timeZone,
      khoiVietCanhVariant,
      leapMonthRule,
    },
    lunar,
    effectiveMonth,
    yearCanChi,
    monthCanChi,
    dayCanChi,
    hourCanChi,
    palaceStems,
    amDuong,
    amDuongLy,
    isThuan,
    menhNapAm,
    menhElement,
    cucNapAm,
    cucElement,
    cucNumber,
    cucName,
    cucMenhRelation,
    menhBranch,
    thanBranch,
    thanPalaceName: palaceNameByBranch[thanBranch],
    tuViBranch,
    thienPhuBranch,
    locTonBranch,
    chuMenh: CHU_MENH_BY_BRANCH[yb],
    chuThan: CHU_THAN_BY_BRANCH[yb],
    tuan,
    triet,
    tuHoa,
    starBranches,
    starBrightness,
    palaces,
    daiVan,
    tieuHanStartBranch,
    tieuHanForViewYear,
    saoLuu,
    notes: {
      luuHaTanBienVsVariants: LUU_HA_KNOWN_VARIANTS,
      chuMenhMaoDau:
        'Using Văn Xương for Mão/Dậu per current project convention; classical Tân Biên prints Văn Khúc.',
      nhamHoaKhoa:
        'Using Tả Phù for Nhâm Hóa Khoa per Tân Biên; Bắc phái / iztro commonly uses Thiên Phủ.',
    },
  };
}
