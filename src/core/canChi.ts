export const STEMS = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'] as const;
export const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'] as const;

const SPELLING: Record<string, string> = {
  'bình': 'Bính', 'kỹ': 'Kỷ', 'quí': 'Quý', 'tí': 'Tý', 'sữu': 'Sửu', 'tị': 'Tỵ',
};

/** Đưa các cách viết khác nhau của hai thư viện lịch về một chính tả. */
export function normalizeCanChi(value: string): string {
  return value
    .trim()
    .split(/\s+/)
    .map((word) => {
      const lower = word.toLowerCase();
      return SPELLING[lower] ?? lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

export function parseCanChi(value: string): { stem: number; branch: number } {
  const [stem, branch] = normalizeCanChi(value).split(' ');
  return {
    stem: STEMS.indexOf(stem as (typeof STEMS)[number]),
    branch: BRANCHES.indexOf(branch as (typeof BRANCHES)[number]),
  };
}

/** Ngũ hổ độn: can của tháng Giêng (Dần) theo can năm. Giáp Kỷ → Bính, Ất Canh → Mậu… */
export function stemOfDan(yearStem: number): number {
  return ((yearStem % 5) * 2 + 2) % 10;
}

export function lunarMonthCanChi(yearStem: number, lunarMonth: number): string {
  return `${STEMS[(stemOfDan(yearStem) + lunarMonth - 1) % 10]} ${BRANCHES[(lunarMonth + 1) % 12]}`;
}

/** Ngũ thử độn: can của giờ Tý theo can ngày. Giáp Kỷ → Giáp, Ất Canh → Bính… */
export function hourCanChi(dayStem: number, hourBranch: number): string {
  return `${STEMS[((dayStem % 5) * 2 + hourBranch) % 10]} ${BRANCHES[hourBranch]}`;
}

/**
 * Can của một cung trên địa bàn: khởi từ cung Dần theo ngũ hổ độn, đi thuận.
 * Tý và Sửu nối tiếp sau Hợi, nên trùng can với Dần và Mão.
 */
export function palaceStem(yearStem: number, branch: number): string {
  return STEMS[(stemOfDan(yearStem) + ((branch + 10) % 12)) % 10];
}
