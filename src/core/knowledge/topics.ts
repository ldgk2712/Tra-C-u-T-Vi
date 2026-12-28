import type { KnowledgeLevel } from './stars';

export interface TopicDefinition {
  id: string;
  title: string;
  primaryPalaces: string[];
  secondaryPalaces: string[];
  keyStars: string[];
  methodology: Record<KnowledgeLevel, string>;
  ruleId: string;
  source: string;
}

const PRIMARY_SOURCE = 'Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang';

export const TOPIC_CATALOG: readonly TopicDefinition[] = [
  {
    id: 'ban-menh',
    title: 'Bản mệnh và khí chất',
    primaryPalaces: ['Mệnh'],
    secondaryPalaces: ['Thiên Di', 'Phúc Đức', 'Quan Lộc', 'Tài Bạch'],
    keyStars: ['Tử Vi', 'Thiên Phủ', 'Thiên Cơ', 'Thái Dương', 'Thái Âm', 'Tả Phù', 'Hữu Bật'],
    methodology: {
      beginner:
        'Đọc cung Mệnh trước để nắm khí chất cốt lõi, sau đó xem cung Thân và cung Thiên Di để hiểu sự khác biệt giữa nội tâm và biểu hiện bên ngoài.',
      advanced:
        'Phối hợp Tam phương tứ chính Mệnh – Tài – Quan – Di, xét Mệnh Vô Chính Diệu (nếu có), tương quan Ngũ hành Bản Mệnh – Cục, Âm Dương thuận/nghịch lý, cung Giáp và Tứ Hóa bản mệnh.',
    },
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'su-nghiep',
    title: 'Sự nghiệp và công danh',
    primaryPalaces: ['Quan Lộc'],
    secondaryPalaces: ['Mệnh', 'Tài Bạch', 'Phu Thê', 'Nô Bộc'],
    keyStars: ['Tử Vi', 'Thiên Phủ', 'Thái Dương', 'Vũ Khúc', 'Thiên Tướng', 'Hóa Quyền', 'Hóa Khoa', 'Quốc Ấn'],
    methodology: {
      beginner:
        'Xem cung Quan Lộc để nhận diện môi trường làm việc phù hợp, đối chiếu cung Mệnh (năng lực) và Tài Bạch (kết quả tài chính).',
      advanced:
        'Đọc trục Mệnh – Quan – Tài – Di kết hợp cung Phu Thê xung chiếu Quan Lộc, Tứ Hóa phi tinh từ can cung Quan Lộc và diễn biến Đại Vận hiện hành để thấy nhịp dịch chuyển công việc.',
    },
    ruleId: 'stars.tu_hoa_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'tai-bach',
    title: 'Tài bạch và tích lũy',
    primaryPalaces: ['Tài Bạch'],
    secondaryPalaces: ['Quan Lộc', 'Điền Trạch', 'Phúc Đức', 'Mệnh'],
    keyStars: ['Vũ Khúc', 'Thiên Phủ', 'Thái Âm', 'Lộc Tồn', 'Hóa Lộc', 'Thiên Mã', 'Địa Không', 'Địa Kiếp'],
    methodology: {
      beginner:
        'Tách rõ cách kiếm tiền (Quan Lộc – Tài Bạch) và cách giữ tài sản (Điền Trạch – Phúc Đức) để có góc nhìn thực tế về tài chính.',
      advanced:
        'Kiểm tra độ sáng sao tài tinh, tổ hợp Lộc Mã giao trì / Song Lộc triều viên, các sao hao tán (Đại Hao, Tiểu Hao, Không, Kiếp), vị trí Hóa Lộc – Hóa Kỵ và Tuần/Triệt đóng tại trục Tài – Phúc.',
    },
    ruleId: 'stars.tu_hoa_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'hon-nhan',
    title: 'Hôn nhân và bạn đời',
    primaryPalaces: ['Phu Thê'],
    secondaryPalaces: ['Phúc Đức', 'Quan Lộc', 'Mệnh', 'Tử Tức'],
    keyStars: ['Thái Âm', 'Thái Dương', 'Tham Lang', 'Thiên Đồng', 'Đào Hoa', 'Hồng Loan', 'Cô Thần', 'Quả Tú'],
    methodology: {
      beginner:
        'Đọc cung Phu Thê để hiểu nhu cầu đồng hành và kiểu tương tác trong tình cảm, sau đó xem thêm cung Phúc Đức và Mệnh.',
      advanced:
        'Xét trục Phu – Quan, Tam hợp Phúc – Di – Phu, đối chiếu sao tình cảm/cô khắc, Tứ Hóa (đặc biệt Hóa Kỵ phi nhập Phu Thê) và nhịp Đại Vận – Tiểu Hạn khi cần xem giai đoạn gắn kết.',
    },
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'suc-khoe',
    title: 'Sức khỏe và lối sống',
    primaryPalaces: ['Tật Ách'],
    secondaryPalaces: ['Mệnh', 'Phụ Mẫu', 'Phúc Đức', 'Điền Trạch'],
    keyStars: ['Thiên Lương', 'Thiên Tướng', 'Thiên Y', 'Thiên Giải', 'Địa Giải', 'Giải Thần', 'Kình Dương', 'Đà La'],
    methodology: {
      beginner:
        'Cung Tật Ách gợi ý nhóm thói quen sinh hoạt cần chú ý và cách cân bằng tinh thần, luôn chỉ mang tính tham khảo dưỡng sinh.',
      advanced:
        'Quan sát ngũ hành các sao bị xung khắc tại Tật Ách, mật độ Lục Sát / Bệnh phù / Tang Hổ, lực hóa giải của Phúc Đức và sao giải, cùng tương tác sao lưu niên trong từng năm xem.',
    },
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'gia-dao',
    title: 'Gia đạo và huyết thống',
    primaryPalaces: ['Phụ Mẫu', 'Tử Tức', 'Huynh Đệ'],
    secondaryPalaces: ['Phúc Đức', 'Điền Trạch', 'Mệnh'],
    keyStars: ['Thái Dương', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương', 'Thiên Khôi', 'Thiên Việt', 'Ân Quang', 'Thiên Quý'],
    methodology: {
      beginner:
        'Xem lần lượt Phụ Mẫu (cha mẹ), Huynh Đệ (anh chị em) và Tử Tức (con cái) đặt trên nền Phúc Đức của cả dòng họ.',
      advanced:
        'Kết hợp Nhật/Nguyệt miếu hãm cho trục phụ mẫu, cung Giáp Mệnh (Phụ Mẫu – Huynh Đệ), trục Điền – Tử và các bộ sao nhân duyên/nâng đỡ (Quang Quý, Tả Hữu, Khôi Việt, Cô Quả).',
    },
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'hoc-van',
    title: 'Học vấn và chuyên môn',
    primaryPalaces: ['Quan Lộc', 'Mệnh'],
    secondaryPalaces: ['Phụ Mẫu', 'Phúc Đức'],
    keyStars: ['Văn Xương', 'Văn Khúc', 'Thiên Khôi', 'Thiên Việt', 'Hóa Khoa', 'Văn Tinh', 'Thiên Cơ', 'Cự Môn'],
    methodology: {
      beginner:
        'Nhìn vào nhóm sao học thuật và cung Quan Lộc – Mệnh để nhận biết phong cách tiếp thu: nghiên cứu lý thuyết, kỹ thuật hay thực hành.',
      advanced:
        'Xét độ hội tụ Xương Khúc, Khôi Việt, Hóa Khoa, Lưu Niên Văn Tinh, Thai Phụ/Phong Cáo tại tam phương Mệnh – Quan – Tài và năm thi cử có Lưu Khôi, Lưu Việt, Lưu Xương/Khoa kích hoạt hay không.',
    },
    ruleId: 'stars.ln_van_tinh_bugfix',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'xuat-ngoai',
    title: 'Xuất ngoại và dịch chuyển',
    primaryPalaces: ['Thiên Di'],
    secondaryPalaces: ['Mệnh', 'Phúc Đức', 'Quan Lộc'],
    keyStars: ['Thiên Mã', 'Lộc Tồn', 'Thái Dương', 'Thái Âm', 'Cự Môn', 'Thiên Cơ', 'L.Thiên Mã'],
    methodology: {
      beginner:
        'Đối chiếu cung Mệnh (ở yên) với cung Thiên Di (đi xa) để hiểu hoàn cảnh nào thuận cho học tập, làm việc hay di chuyển.',
      advanced:
        'Kiểm tra thế Mệnh – Di xung chiếu, Thiên Mã (gặp Lộc Tồn/Hóa Lộc hoặc Triệt/Tuần), sát tinh trục Di và năm xem có Lưu Thiên Mã/Lưu Thái Tuế động cung Thiên Di hay không.',
    },
    ruleId: 'cycles.dai_van_tieu_han_luu_nien',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'bat-dong-san',
    title: 'Bất động sản và nơi ở',
    primaryPalaces: ['Điền Trạch'],
    secondaryPalaces: ['Tài Bạch', 'Tử Tức', 'Phúc Đức', 'Huynh Đệ'],
    keyStars: ['Thái Âm', 'Thiên Phủ', 'Vũ Khúc', 'Tử Vi', 'Lộc Tồn', 'Hóa Lộc', 'Tuần', 'Triệt'],
    methodology: {
      beginner:
        'Cung Điền Trạch phản ánh xu hướng ổn định hay thay đổi nơi ở và khả năng tích lũy nhà đất dài hạn.',
      advanced:
        'Phối hợp trục Điền – Tử, tam hợp Điền – Huynh – Tật, độ sáng của Thái Âm/Thiên Phủ/Vũ Khúc cùng ảnh hưởng Tuần/Triệt và Đại Vận đi qua cung Điền để đọc nhịp chuyển dịch tài sản cố định.',
    },
    ruleId: 'stars.tuan_triet',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'quan-he-xa-hoi',
    title: 'Quan hệ xã hội và hợp tác',
    primaryPalaces: ['Nô Bộc'],
    secondaryPalaces: ['Thiên Di', 'Huynh Đệ', 'Phụ Mẫu', 'Quan Lộc'],
    keyStars: ['Tả Phù', 'Hữu Bật', 'Thiên Khôi', 'Thiên Việt', 'Ân Quang', 'Thiên Quý', 'Hóa Kỵ', 'Thiên Hình'],
    methodology: {
      beginner:
        'Đọc cung Nô Bộc kết hợp Thiên Di và Huynh Đệ để nhận biết kiểu cộng sự phù hợp và cách xây dựng lòng tin bền vững.',
      advanced:
        'Xét trục Huynh – Nô, tam hợp Phụ – Nô – Tử, tương tác giữa Hóa Lộc/Khoa với Hóa Kỵ/Thiên Hình/Kình Đà và vị trí Nhị hợp của Nô Bộc với các cung trọng yếu.',
    },
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
];

export function findTopic(topicId: string): TopicDefinition | null {
  return TOPIC_CATALOG.find((t) => t.id === topicId) ?? null;
}
