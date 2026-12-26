export type Element = 'kim' | 'moc' | 'thuy' | 'hoa' | 'tho';
export type Gender = 'Nam giới' | 'Nữ giới';
export type HourKey =
  | 'ty' | 'suu' | 'dan' | 'mao' | 'thin' | 'ty_snake'
  | 'ngo' | 'mui' | 'than' | 'dau' | 'tuat' | 'hoi';

/** Thông tin đủ để dựng lại một lá số. `dob` luôn là dương lịch, dạng YYYY-MM-DD. */
export interface BirthInput {
  name: string;
  dob: string;
  hour: HourKey;
  gender: Gender;
  viewYear: number;
}

/** M miếu, V vượng, Đ đắc, B bình, H hãm; null khi thư viện không xếp hạng sao này. */
export type StarStatus = 'M' | 'V' | 'Đ' | 'B' | 'H' | null;

export interface Star {
  name: string;
  element: Element;
  status: StarStatus;
}

export interface Palace {
  /** Chỉ số địa chi: 0 = Tý … 11 = Hợi. */
  branch: number;
  /** Mã cung dùng làm khóa lưu trữ, giữ nguyên từ phiên bản đầu. */
  id: string;
  stem: string;
  name: string;
  /** Tuổi âm bắt đầu Đại Vận 10 năm đóng tại cung. */
  daiVanStart: number;
  mainStars: Star[];
  goodStars: Star[];
  badStars: Star[];
  annualStars: Star[];
  /** Địa chi của năm mà Tiểu Hạn rơi vào cung này. */
  tieuHan: string;
  trangSinh: string;
  isThan: boolean;
  isTuan: boolean;
  isTriet: boolean;
}

export interface CalendarDate {
  day: number;
  month: number;
  year: number;
}

export interface ChartInfo {
  name: string;
  gender: Gender;
  hour: HourKey;
  solar: CalendarDate;
  lunar: CalendarDate & { leap: boolean };
  yearCanChi: string;
  monthCanChi: string;
  dayCanChi: string;
  hourCanChi: string;
  viewYear: number;
  viewYearCanChi: string;
  /** Tuổi âm trong năm xem. */
  age: number;
  amDuong: string;
  amDuongLy: string;
  menh: string;
  menhElement: Element;
  cuc: string;
  cucNumber: number;
  cucElement: Element;
  cucMenhRelation: string;
  menhChu: string;
  thanChu: string;
}

export interface Chart {
  /** Luôn đủ 12 cung, xếp theo địa chi từ Tý đến Hợi. */
  palaces: Palace[];
  info: ChartInfo;
}
