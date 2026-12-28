export const RULESET_VERSION = 'vn-thai-thu-lang-2.2.0';

/** Tùy chọn cấu hình quy tắc an sao cho các điểm có dị bản trường phái. */
export interface ChartRuleOptions {
  lateZi?: 'same_day' | 'next_day';
  birthHour24?: number;
  leapMonthPolicy?: 'keep_month' | 'split_15';
  khoiVietCanh?: 'ngo_dan_natal_suu_mui_annual' | 'ngo_dan' | 'suu_mui';
  calendarSource?: 'vn_almanac' | 'astronomical_utc7';
  menhChuMode?: 'year_branch_xuong' | 'year_branch_khuc' | 'menh_branch_khuc';
  thanChuMode?: 'ty_hoa' | 'ty_linh';
}

export const DEFAULT_RULE_OPTIONS: Required<Omit<ChartRuleOptions, 'birthHour24'>> = {
  lateZi: 'same_day',
  leapMonthPolicy: 'keep_month',
  khoiVietCanh: 'ngo_dan_natal_suu_mui_annual',
  calendarSource: 'vn_almanac',
  menhChuMode: 'year_branch_xuong',
  thanChuMode: 'ty_hoa',
};

export type RuleCategory =
  | 'calendar'
  | 'canchi'
  | 'placement'
  | 'main_stars'
  | 'minor_stars'
  | 'tu_hoa'
  | 'void_stars'
  | 'cycles';

export type RuleClassification = 'consensus' | 'school_convention' | 'bugfix';

export interface RuleDefinition {
  id: string;
  version: string;
  title: string;
  category: RuleCategory;
  classification: RuleClassification;
  formula: string;
  defaultChoice: string;
  alternatives: string[];
  sources: string[];
}

/** Bộ 15 quy tắc an sao chuẩn Nam phái Việt Nam (v2.2.0) làm nguồn sự thật duy nhất. */
export const TUVI_RULESET: readonly RuleDefinition[] = [
  {
    id: 'calendar.vn_utc7',
    version: '2.2.0',
    title: 'Đổi lịch Dương ↔ Âm theo múi giờ Việt Nam (UTC+7)',
    category: 'calendar',
    classification: 'consensus',
    formula:
      'Mặc định (calendarSource = "vn_almanac") dùng bảng bit-packing TK19–TK22 của @dqcai/vn-lunar (khớp lịch sử Việt Nam: UTC+8 / Lịch Hiệp Kỷ trước 1968, UTC+7 / kinh tuyến 105°Đ từ 1968 theo Nghị định 121-CP; chặn cứng 1800–2199 để tránh 225 mục hex cụt ở TK13–TK18). Tùy chọn calendarSource = "astronomical_utc7" dùng thuật toán thuần thiên văn Jean Meeus Ch. 49 (25 + 14 số hạng) + NASA Espenak-Meeus ΔT cố định UTC+7, không bảng tra.',
    defaultChoice: 'vn_almanac — Lịch Âm Việt Nam lịch sử (ví dụ Tết Ất Sửu 21/01/1985; đối chiếu 1968–2100 khớp 1.644/1.645 tháng Sóc với Meeus Ch. 49).',
    alternatives: [
      'astronomical_utc7 — Thuần thiên văn UTC+7 áp dụng nhất quán cho cả trước 1968 lẫn mốc sát nửa đêm 2054-05-07 (Sóc 17:00:23 UTC = 00:00:23 UTC+7 ngày 08/05, nằm trong sai số ΔT).',
      'Lịch Âm Trung Quốc UTC+8 (dùng bởi iztro; Tết Ất Sửu rơi vào 20/02/1985 do lệch giờ Sóc đêm 20/01).',
    ],
    sources: [
      'Hồ Ngọc Đức — Thuật toán Âm lịch Việt Nam (UTC+7, lịch sử chuyển múi 1968)',
      'Jean Meeus — Astronomical Algorithms (2nd ed., Ch. 49)',
      'Espenak & Meeus (2006) — Five Millennium Canon ΔT polynomial',
      '@dqcai/vn-lunar (bảng TK19–TK22)',
    ],
  },
  {
    id: 'calendar.late_zi',
    version: '2.1.0',
    title: 'Quy ước giờ Tý muộn (23:00 – 23:59)',
    category: 'calendar',
    classification: 'school_convention',
    formula:
      'Xác định ngày Dương lịch hiệu lực trước khi đổi sang Âm lịch và tính Can Chi ngày/giờ. Với lateZi = "next_day" khi birthHour24 === 23 và hour === "ty", cộng thêm 1 ngày UTC vào ngày sinh Dương lịch (không để tuvi-neo cộng trùng).',
    defaultChoice: 'same_day — giữ nguyên ngày người dùng nhập (giữ tương thích ngược với các hồ sơ cũ).',
    alternatives: [
      'next_day — xem 23:00–23:59 là Dạ Tý/đầu ngày hôm sau, chuyển ngày Dương lịch +1 trước khi tính Âm lịch, Can Chi ngày và giờ.',
    ],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên (phân biệt Tý sớm / Tý muộn)',
      'iztro — cấu hình giờ Tý muộn (晚子时)',
    ],
  },
  {
    id: 'calendar.leap_month',
    version: '2.1.0',
    title: 'Quy ước tháng nhuận âm lịch',
    category: 'calendar',
    classification: 'school_convention',
    formula:
      'Khi ngày sinh rơi vào tháng nhuận âm lịch (lunar.leap === true), mặc định giữ nguyên số tháng nhuận; nếu chọn split_15 và lunar.day > 15 thì tính tháng hiệu lực là (lunar.month % 12) + 1 và an lại lá số theo tháng âm đó.',
    defaultChoice: 'keep_month — giữ nguyên số tháng như tháng chính.',
    alternatives: [
      'split_15 — nửa đầu tháng nhuận (mùng 1–15) giữ nguyên tháng, nửa sau (16–30) sang tháng kế tiếp (tương đương fixLeap của iztro).',
    ],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên',
      'iztro — tùy chọn fixLeap',
    ],
  },
  {
    id: 'canchi.pillars_and_palace_stems',
    version: '2.0.0',
    title: 'Tứ Trụ Can Chi và Thiên Can 12 cung (Ngũ Hổ Độn / Ngũ Thử Độn)',
    category: 'canchi',
    classification: 'bugfix',
    formula:
      'Can tháng Giêng (Dần) = ((yearStem % 5) * 2 + 2) % 10 (Ngũ Hổ Độn). Can cung thứ b = (stemOfDan(yearStem) + (b + 10) % 12) % 10 (nên Tý/Sửu nối sau Hợi và trùng can Dần/Mão). Can giờ = ((dayStem % 5) * 2 + hourBranch) % 10 (Ngũ Thử Độn). Chuẩn hóa chính tả Kỷ/Kỹ, Quý/Quí, Tý/Tí, Sửu/Sữu, Tỵ/Tị.',
    defaultChoice: 'Tính độc lập trong src/core/canChi.ts, bỏ qua trường CanCung sai của tuvi-neo.',
    alternatives: [
      'tuvi-neo cũ dùng CanCung = (tcNam + i) % 10 sai quy luật Ngũ Hổ Độn (đã loại bỏ).',
    ],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên',
      'Bản duyệt AstroTuVi ngày 26/12/2026 (khớp lá số tham chiếu)',
    ],
  },
  {
    id: 'menh_than_cuc.placement',
    version: '2.0.0',
    title: 'An Mệnh, An Thân, Định Cục theo Nạp Âm và Tương quan Mệnh – Cục',
    category: 'placement',
    classification: 'consensus',
    formula:
      'Khởi cung Dần đếm thuận đến tháng sinh rồi đếm nghịch đến giờ sinh được cung Mệnh; đếm thuận đến giờ sinh được cung Thân. Lấy Can của cung Mệnh ghép với Chi cung Mệnh tra Lục Thập Hoa Giáp Nạp Âm suy Cục (Thủy 2, Mộc 3, Kim 4, Thổ 5, Hỏa 6). Tương quan Mệnh – Cục so ngũ hành Nạp Âm năm sinh với hành của Cục.',
    defaultChoice: 'Chuẩn Nam phái đồng thuận (khớp 120/120 cặp Can – Mệnh với chuẩn độc lập).',
    alternatives: [
      'Không có dị bản đáng kể cho công thức An Mệnh, An Thân và Định Cục; riêng Chủ Mệnh và Chủ Thân được tách thành quy tắc placement.menh_chu_than_chu.',
    ],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên',
      'doanguyen/lasotuvi (AmDuong.py)',
    ],
  },
  {
    id: 'placement.menh_chu_than_chu',
    version: '2.2.0',
    title: 'Quy ước sao Chủ Mệnh và Chủ Thân',
    category: 'placement',
    classification: 'school_convention',
    formula:
      'Bảng Chủ Mệnh theo địa chi: [Tý: Tham Lang, Sửu/Hợi: Cự Môn, Dần/Tuất: Lộc Tồn, Mão/Dậu: Văn Xương hoặc Văn Khúc, Thìn/Thân: Liêm Trinh, Tỵ/Mùi: Vũ Khúc, Ngọ: Phá Quân]; tra theo chi năm sinh (year_branch_*) hoặc chi cung Mệnh (menh_branch_khuc). Bảng Chủ Thân theo chi năm sinh: [Tý/Ngọ: Hỏa Tinh hoặc Linh Tinh (ở năm Tý), Sửu/Mùi: Thiên Tướng, Dần/Thân: Thiên Lương, Mão/Dậu: Thiên Đồng, Thìn/Tuất: Văn Xương, Tỵ/Hợi: Thiên Cơ].',
    defaultChoice:
      'menhChuMode = "year_branch_xuong" & thanChuMode = "ty_hoa" — khớp mặc định của tuvi-neo và iztro ("Tý Ngọ an Hỏa Tinh").',
    alternatives: [
      'menhChuMode = "year_branch_khuc" — dùng chi năm sinh nhưng Mão/Dậu là Văn Khúc.',
      'menhChuMode = "menh_branch_khuc" — dùng chi cung Mệnh và Mão/Dậu là Văn Khúc (theo Tử Vi Đẩu Số Toàn Thư / iztro).',
      'thanChuMode = "ty_linh" — tuổi Tý đặt Chủ Thân là Linh Tinh (một số sách/phần mềm Nam phái Việt Nam).',
    ],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên',
      'Tử Vi Đẩu Số Toàn Thư (bảng Mệnh Chủ theo cung Mệnh, Thân Chủ theo chi năm)',
      'tuvi-neo 1.0.7 & SylarLong/iztro v2.7.1',
    ],
  },
  {
    id: 'stars.chinh_tinh_14',
    version: '2.0.0',
    title: 'An 14 Chính Tinh (Tử Vi và Thiên Phủ đối xứng qua trục Dần – Thân)',
    category: 'main_stars',
    classification: 'consensus',
    formula:
      'Tìm vị trí sao Tử Vi từ số Cục và ngày sinh âm lịch (khớp 150/150 cặp Cục–Ngày). Vòng Tử Vi đi nghịch (Tử Vi, Thiên Cơ, cách 1 Thái Dương, Vũ Khúc, Thiên Đồng, cách 2 Liêm Trinh). Thiên Phủ đối xứng Tử Vi qua trục Dần – Thân: branch(Thiên Phủ) = (4 - branch(Tử Vi)) mod 12; vòng Thiên Phủ đi thuận (Phủ, Âm, Tham, Cự, Tướng, Lương, Sát, cách 3 Phá Quân).',
    defaultChoice: 'Sử dụng bộ 14 chính tinh từ tuvi-neo (đã kiểm chứng 150/150 cặp Cục–Ngày).',
    alternatives: ['Không có dị bản về vị trí 14 chính tinh giữa các trường phái lớn.'],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên',
      'doanguyen/lasotuvi & SylarLong/iztro',
    ],
  },
  {
    id: 'stars.phu_tinh_nam_phai',
    version: '2.0.0',
    title: 'Hệ thống Phụ Tinh Nam Phái (Vòng Thái Tuế, Lộc Tồn/Bác Sĩ, Tràng Sinh, Lục Sát, Lục Cát)',
    category: 'minor_stars',
    classification: 'consensus',
    formula:
      'Bao gồm vòng Thái Tuế (12 sao), vòng Lộc Tồn – Bác Sĩ (12 sao, Dương Nam Âm Nữ thuận, Âm Nam Dương Nữ nghịch), vòng Tràng Sinh (12 sao theo Cục và Âm Dương Nam Nữ), Lục Sát (Kình, Đà, Không, Kiếp, Hỏa, Linh), Lục Cát (Xương, Khúc, Tả, Hữu, Khôi, Việt), Đào Hồng Hỷ, Cô Quả, Thiên Mã, Khốc Hư, Hình Riêu Y, Thiên Thương/Thiên Sứ, Đẩu Quân và Thiên Không.',
    defaultChoice: 'Theo chuẩn Nam phái Việt Nam (tuvi-neo kèm các bản vá lỗi v2.1.0).',
    alternatives: [
      'Một số nhánh Bắc phái tính Hỏa – Linh luôn đếm thuận theo giờ sinh hoặc đặt Thủy – Thổ đồng cung ở vòng Tràng Sinh.',
    ],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên',
      'doanguyen/lasotuvi (DiaBan.py, Sao.py)',
    ],
  },
  {
    id: 'stars.ln_van_tinh_bugfix',
    version: '2.1.0',
    title: 'Sửa lỗi vị trí Lưu Niên Văn Tinh (Văn Tinh) ở tuổi Nhâm',
    category: 'minor_stars',
    classification: 'bugfix',
    formula:
      'Lưu Niên Văn Tinh an tại (Lộc Tồn + 3) mod 12: Giáp Tỵ, Ất Ngọ, Bính Mậu Thân, Đinh Kỷ Dậu, Canh Hợi, Tân Tý, Nhâm Dần, Quý Mão. Với can Nhâm (yearStem = 8), Lộc Tồn tại Hợi (11) nên Văn Tinh đóng tại Dần (2), ngũ hành Hỏa.',
    defaultChoice: 'Chuyển Văn Tinh tuổi Nhâm từ Dậu (9) sang Dần (2) trong src/core/chart.ts.',
    alternatives: [
      'tuvi-neo 1.0.7 gán cứng mảng pos[8] = 10 (Dậu, trùng Đinh/Kỷ) — lỗi nhập liệu từ mã C# cũ đã được sửa.',
    ],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên',
      'Cụ Thiên Lương — Tử Vi Nghiệm Lý',
      'doanguyen/lasotuvi & SylarLong/iztro (đều an tại Dần)',
    ],
  },
  {
    id: 'stars.da_la_brightness_bugfix',
    version: '2.1.0',
    title: 'Sửa lỗi độ sáng sao Đà La tại cung Tỵ (tuổi Đinh, Kỷ)',
    category: 'minor_stars',
    classification: 'bugfix',
    formula:
      'Đà La chỉ Đắc địa (Đ) tại Tứ Mộ: Sửu (1), Thìn (4), Mùi (7), Tuất (10); các cung còn lại đều Hãm địa (H). Với tuổi Đinh và Kỷ (Lộc Tồn tại Ngọ), Đà La đóng tại Tỵ (5) phải mang độ sáng Hãm (H).',
    defaultChoice: 'Ghi đè status của Đà La thành [1, 4, 7, 10].includes(branch) ? "Đ" : "H".',
    alternatives: [
      'tuvi-neo 1.0.7 chứa chuỗi lỗi dac: "5b286a", ham: "134579bc" (trùng ký tự 5/b và thừa Tỵ/Dậu ở dac) dẫn tới gán nhầm Đắc (Đ) tại Tỵ.',
    ],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên',
      'Đối chiếu bảng độ sáng Nam phái & Bắc phái (Đà La chỉ Đắc tại Tứ Mộ)',
    ],
  },
  {
    id: 'stars.tu_hoa_nam_phai',
    version: '2.0.0',
    title: 'Bảng Tứ Hóa 10 Thiên Can theo Nam phái',
    category: 'tu_hoa',
    classification: 'school_convention',
    formula:
      'Giáp (Liêm, Phá, Vũ, Nhật) · Ất (Cơ, Lương, Tử, Âm) · Bính (Đồng, Cơ, Xương, Liêm) · Đinh (Âm, Đồng, Cơ, Cự) · Mậu (Tham, Âm, Bật, Cơ) · Kỷ (Vũ, Tham, Lương, Khúc) · Canh (Nhật, Vũ, Âm, Đồng) · Tân (Cự, Nhật, Khúc, Xương) · Nhâm (Lương, Tử, Tả, Vũ) · Quý (Phá, Cự, Âm, Tham). Dùng chung cho bản mệnh và Tứ Hóa theo can cung/năm xem.',
    defaultChoice: 'Nam phái Thái Thứ Lang (Canh: Nhật–Vũ–Âm–Đồng; Nhâm: Lương–Tử–Tả–Vũ).',
    alternatives: [
      'Trung Châu / Bắc phái: can Canh dùng Đồng–Âm đảo chỗ (hoặc Thiên Tướng ở Hóa Khoa); một số nhánh Bắc phái can Nhâm dùng Thiên Phủ thay Tả Phù.',
    ],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên',
      'src/core/tuHoa.ts',
    ],
  },
  {
    id: 'stars.khoi_viet_canh',
    version: '2.1.0',
    title: 'An Thiên Khôi – Thiên Việt can Canh',
    category: 'minor_stars',
    classification: 'school_convention',
    formula:
      'Hai khẩu quyết cổ truyền cho can Canh (yearStem = 6): "Canh Tân phùng mã hổ" đặt Khôi tại Ngọ (6), Việt tại Dần (2); "Giáp Mậu Canh ngưu dương" đặt Khôi tại Sửu (1), Việt tại Mùi (7).',
    defaultChoice:
      'ngo_dan_natal_suu_mui_annual — giữ tương thích lịch sử: bản mệnh Ngọ/Dần (tuvi-neo), sao lưu Sửu/Mùi (annualStars).',
    alternatives: [
      'ngo_dan — thống nhất Ngọ/Dần cho cả bản mệnh và sao lưu.',
      'suu_mui — thống nhất Sửu/Mùi cho cả bản mệnh và sao lưu (phổ biến ở Bắc phái / iztro).',
    ],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên',
      'docs/QUY-TAC-TU-VI.md & docs/EXTERNAL-RESEARCH.md',
    ],
  },
  {
    id: 'stars.luu_ha_thien_tru_variants',
    version: '2.1.0',
    title: 'Ghi nhận dị bản Lưu Hà (Đinh/Mậu/Canh/Tân) và Thiên Trù',
    category: 'minor_stars',
    classification: 'school_convention',
    formula:
      'Mặc định giữ bảng tra của tuvi-neo: Lưu Hà = [Dậu, Tuất, Mùi, Thìn, Tỵ, Ngọ, Thân, Mão, Hợi, Dần]; Thiên Trù = [Tỵ, Ngọ, Tý, Tỵ, Ngọ, Thân, Dần, Ngọ, Dậu, Tuất].',
    defaultChoice: 'Giữ nguyên bảng mặc định của tuvi-neo (phổ biến trong các phần mềm Tử Vi Việt Nam cũ).',
    alternatives: [
      'Bản in Tử Vi Đẩu Số Tân Biên có dị bản Lưu Hà: Đinh → Thân, Mậu → Tý hoặc Tỵ, Canh → Mão, Tân → Thìn; và một số dị bản Thiên Trù khác giữa các lần in và doanguyen/lasotuvi.',
    ],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên (so sánh các bản in)',
      'tuvi-neo quanPhucHaTru() & doanguyen/lasotuvi',
    ],
  },
  {
    id: 'stars.tuan_triet',
    version: '2.0.0',
    title: 'Tuần Trung Không Vong và Triệt Lộ Không Vong',
    category: 'void_stars',
    classification: 'consensus',
    formula:
      'Tuần Không xác định theo tuần Giáp của Can Chi năm sinh (2 cung địa chi cuối không có thiên can trong tuần 10 chi). Triệt Không xác định theo Can năm sinh: Giáp/Kỷ → Thân Dậu, Ất/Canh → Ngọ Mùi, Bính/Tân → Thìn Tỵ, Đinh/Nhâm → Dần Mão, Mậu/Quý → Tý Sửu.',
    defaultChoice: 'An đủ đúng 2 cung Tuần và 2 cung Triệt từ tuvi-neo (đã kiểm chứng trên 400+ lá số ngẫu nhiên).',
    alternatives: ['Không có dị bản đáng kể trong hệ thống Tử Vi Việt Nam.'],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên',
      'doanguyen/lasotuvi & tuvi-neo tuanTriet()',
    ],
  },
  {
    id: 'cycles.dai_van_tieu_han_luu_nien',
    version: '2.1.0',
    title: 'Đại Vận 12 cung, Tiểu Hạn và 11 Sao Lưu niên (kèm Lưu Bạch Hổ)',
    category: 'cycles',
    classification: 'bugfix',
    formula:
      'Đại Vận khởi tại Mệnh với tuổi âm bằng số Cục, mỗi cung 10 năm đủ 12 cung (Dương Nam, Âm Nữ thuận; Âm Nam, Dương Nữ nghịch). Tiểu Hạn nam thuận nữ nghịch theo tam hợp tuổi. 11 Sao Lưu niên theo Can Chi năm xem: L.Thái Tuế (chi), L.Tang Môn (chi + 2), L.Bạch Hổ (chi + 8, đối cung L.Tang Môn), L.Thiên Khốc (6 − chi), L.Thiên Hư (6 + chi), L.Lộc Tồn, L.Kình Dương (Lộc + 1), L.Đà La (Lộc − 1), L.Thiên Khôi, L.Thiên Việt, L.Thiên Mã. Kết hợp Lưu Tứ Hóa theo can năm xem trong tuHoa.ts.',
    defaultChoice:
      'Tính đủ 12 cung Đại Vận trong chart.ts, trích Tiểu Hạn từ sao loại "V" trong raw data, an Lưu Bạch Hổ = chi + 8 (đã sửa ngày 26/12/2026).',
    alternatives: [
      'tuvi-neo daiVan() chỉ tính 10 cung; JSON formatter chỉ in chi cung thay cho Tiểu Hạn; phiên bản cũ của AstroTuVi đặt nhầm Lưu Bạch Hổ tại chi + 6.',
    ],
    sources: [
      'Vân Đằng Thái Thứ Lang — Tử Vi Đẩu Số Tân Biên',
      'Cách an các sao lưu — bản duyệt AstroTuVi ngày 26/12/2026',
    ],
  },
];

export const getRuleById = (id: string): RuleDefinition | undefined =>
  TUVI_RULESET.find((rule) => rule.id === id);

export function getRulesetSummary() {
  const byClassification: Record<RuleClassification, number> = {
    consensus: 0,
    school_convention: 0,
    bugfix: 0,
  };
  const byCategory: Record<RuleCategory, number> = {
    calendar: 0,
    canchi: 0,
    placement: 0,
    main_stars: 0,
    minor_stars: 0,
    tu_hoa: 0,
    void_stars: 0,
    cycles: 0,
  };
  for (const rule of TUVI_RULESET) {
    byClassification[rule.classification] += 1;
    byCategory[rule.category] += 1;
  }
  return {
    version: RULESET_VERSION,
    totalRules: TUVI_RULESET.length,
    byClassification,
    byCategory,
    defaultOptions: DEFAULT_RULE_OPTIONS,
  };
}
