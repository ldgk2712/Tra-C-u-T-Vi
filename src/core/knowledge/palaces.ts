import { PALACE_TOPICS } from '../constants';

export interface PalaceKnowledge {
  name: string;
  slug: string;
  aliases: string[];
  topic: string;
  beginner: string;
  advanced: string;
  ruleId: string;
  source: string;
}

const PRIMARY_SOURCE = 'Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang';

const foldText = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export const PALACE_KNOWLEDGE: readonly PalaceKnowledge[] = [
  {
    name: 'Mệnh',
    slug: 'menh',
    aliases: ['cung mệnh', 'bản mệnh', 'mệnh cung'],
    topic: PALACE_TOPICS['Mệnh'],
    beginner:
      'Cung Mệnh là trung tâm của lá số, phản ánh khí chất, khuynh hướng tính cách, năng lực nền tảng và cách một người bước vào đời. Khi xem Mệnh cần nhìn kèm chính tinh, phụ tinh và vị trí cung Thân.',
    advanced:
      'Tam phương tứ chính gồm Mệnh – Tài Bạch – Quan Lộc (tam hợp) và Thiên Di (xung chiếu), kết hợp Nhị hợp, hai cung Giáp kề (Phụ Mẫu – Huynh Đệ) cùng tương quan Ngũ hành Bản Mệnh – Cục. Khi Mệnh Vô Chính Diệu phải mượn chính tinh cung Thiên Di xung chiếu, đồng thời xét Tuần/Triệt và sao không để đánh giá độ tụ khí.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Phụ Mẫu',
    slug: 'phu-mau',
    aliases: ['phụ', 'cung phụ mẫu', 'tướng mạo'],
    topic: PALACE_TOPICS['Phụ Mẫu'],
    beginner:
      'Cung Phụ Mẫu nói về nhân duyên với cha mẹ, sự nâng đỡ từ bề trên, cấp trên và nền tảng giáo dục đầu đời. Cung này cũng góp phần phản ánh khí sắc bên ngoài và cách giao tiếp với người lớn tuổi.',
    advanced:
      'Tam phương tứ chính gồm Phụ Mẫu – Nô Bộc – Tử Tức và Tật Ách (xung chiếu); Giáp kề Mệnh và Phúc Đức nên ảnh hưởng trực tiếp tới môi trường nuôi dưỡng bản mệnh. Khi cung Vô Chính Diệu cần mượn chính tinh Tật Ách xung chiếu và phối hợp Thái Dương (cha), Thái Âm (mẹ) cùng Tuần/Triệt để tránh kết luận phiến diện.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Phúc Đức',
    slug: 'phuc-duc',
    aliases: ['phúc', 'cung phúc đức'],
    topic: PALACE_TOPICS['Phúc Đức'],
    beginner:
      'Cung Phúc Đức thể hiện đời sống tinh thần, sự an yên trong nội tâm, nếp sống dòng họ và cách một người phục hồi sau khó khăn. Đây là điểm tựa quan trọng hỗ trợ cả Mệnh lẫn hậu vận.',
    advanced:
      'Tam phương tứ chính gồm Phúc Đức – Phu Thê – Thiên Di và Tài Bạch (xung chiếu), Nhị hợp và Giáp cung (Phụ Mẫu – Điền Trạch) phản ánh mối liên hệ giữa nếp phúc gia đình, hôn nhân và quan niệm tiền bạc. Nếu Vô Chính Diệu cần mượn chính tinh cung Tài Bạch; xét kỹ Tứ Hóa và sát tinh để phân biệt nội tâm động hay tĩnh.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Điền Trạch',
    slug: 'dien-trach',
    aliases: ['điền', 'cung điền trạch', 'nhà đất'],
    topic: PALACE_TOPICS['Điền Trạch'],
    beginner:
      'Cung Điền Trạch đại diện cho nơi ở, môi trường sống, nhà cửa, đất đai và khả năng tích lũy tài sản cố định. Ngoài vật chất, cung này còn cho thấy cảm giác ổn định ở gia đạo và nơi làm việc.',
    advanced:
      'Tam phương tứ chính gồm Điền Trạch – Huynh Đệ – Tật Ách và Tử Tức (xung chiếu); Giáp cung Phúc Đức và Quan Lộc nên điền sản gắn chặt với nếp nhà và sự nghiệp. Khi Vô Chính Diệu mượn chính tinh Tử Tức xung chiếu; xét thêm nhóm sao thổ/kim tài sản (Thái Âm, Vũ Khúc, Thiên Phủ, Lộc Tồn) và Tuần/Triệt để đọc nhịp thay đổi chỗ ở.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Quan Lộc',
    slug: 'quan-loc',
    aliases: ['quan', 'sự nghiệp', 'cung quan lộc', 'công danh'],
    topic: PALACE_TOPICS['Quan Lộc'],
    beginner:
      'Cung Quan Lộc phản ánh cách làm việc, môi trường nghề nghiệp phù hợp, thái độ với học tập và trách nhiệm xã hội. Xem Quan Lộc luôn đặt cạnh Mệnh và Tài Bạch để thấy con đường phát triển bền vững.',
    advanced:
      'Tam phương tứ chính gồm Quan Lộc – Mệnh – Tài Bạch và Phu Thê (xung chiếu), tạo thế liên kết giữa năng lực cá nhân, dòng tiền và bạn đời/đối tác dài hạn; Giáp Điền Trạch và Nô Bộc. Nếu Vô Chính Diệu cần mượn chính tinh Phu Thê xung chiếu, kết hợp xét Hóa Quyền/Khoa/Lộc và vị trí Tứ Hóa phi tinh từ can cung.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Nô Bộc',
    slug: 'no-boc',
    aliases: ['nô', 'bộc', 'giao hữu', 'cung nô bộc'],
    topic: PALACE_TOPICS['Nô Bộc'],
    beginner:
      'Cung Nô Bộc cho biết mối quan hệ với bạn bè, đồng nghiệp, cộng sự, cấp dưới và mức độ hỗ trợ từ tập thể. Khi mở rộng công việc hoặc hợp tác, cung này rất đáng tham chiếu.',
    advanced:
      'Tam phương tứ chính gồm Nô Bộc – Phụ Mẫu – Tử Tức và Huynh Đệ (xung chiếu), thể hiện tương tác giữa cấp trên, người ngang hàng và người dưới; Giáp Quan Lộc và Thiên Di. Khi Vô Chính Diệu mượn chính tinh Huynh Đệ xung chiếu; đối chiếu Nhị hợp và Hóa Kỵ để nhận diện ranh giới hợp tác rõ ràng.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Di',
    slug: 'thien-di',
    aliases: ['di', 'cung thiên di', 'xuất ngoại'],
    topic: PALACE_TOPICS['Thiên Di'],
    beginner:
      'Cung Thiên Di mô tả biểu hiện của một người khi ra ngoài xã hội, đi xa, làm việc ở môi trường mới hoặc xuất ngoại. Đây là cung đối diện trực tiếp với cung Mệnh.',
    advanced:
      'Tam phương tứ chính gồm Thiên Di – Phúc Đức – Phu Thê và Mệnh (xung chiếu), Giáp Nô Bộc và Tật Ách. Trục Mệnh – Di biểu thị sự cân bằng giữa nội lực và hoàn cảnh bên ngoài; nếu Thiên Di Vô Chính Diệu phải mượn chính tinh Mệnh, đồng thời kiểm tra Thiên Mã, Lộc Mã, Tuần/Triệt để đánh giá mức độ dịch chuyển.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Tật Ách',
    slug: 'tat-ach',
    aliases: ['tật', 'cung tật ách', 'sức khỏe'],
    topic: PALACE_TOPICS['Tật Ách'],
    beginner:
      'Cung Tật Ách phản ánh những thói quen thể chất, căng thẳng tinh thần và điểm nhạy cảm sức khỏe cần chủ động giữ gìn. Thông tin ở đây mang tính nhắc nhở chăm sóc, không thay thế chẩn đoán y khoa.',
    advanced:
      'Tam phương tứ chính gồm Tật Ách – Điền Trạch – Huynh Đệ và Phụ Mẫu (xung chiếu), Giáp Thiên Di và Tài Bạch. Khi xem cần xét ngũ hành các sao bị hình khắc, Lục Sát, Tuần/Triệt và sao giải (Thiên Giải, Địa Giải, Giải Thần, Thiên Y); nếu Vô Chính Diệu mượn chính tinh Phụ Mẫu và đối chiếu Mệnh để đọc sức bền tổng thể.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Tài Bạch',
    slug: 'tai-bach',
    aliases: ['tài', 'cung tài bạch', 'tiền bạc', 'tài chính'],
    topic: PALACE_TOPICS['Tài Bạch'],
    beginner:
      'Cung Tài Bạch nói về thái độ với tiền bạc, phương thức tạo thu nhập và cách chi tiêu hằng ngày. Để hiểu trọn bức tranh tài chính, nên đọc cùng Quan Lộc (cách làm) và Điền Trạch (khả năng giữ tài sản).',
    advanced:
      'Tam phương tứ chính gồm Tài Bạch – Mệnh – Quan Lộc và Phúc Đức (xung chiếu), Giáp Tật Ách và Tử Tức. Nếu Tài Bạch Vô Chính Diệu cần mượn chính tinh Phúc Đức xung chiếu; xét đồng bộ Hóa Lộc, Lộc Tồn, Song Lộc, sao hao/kiếp và Tứ Hóa phi tinh từ can cung để phân biệt dòng tiền chủ động, nguồn lực tích lũy hay biến động chi tiêu.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Tử Tức',
    slug: 'tu-tuc',
    aliases: ['tử', 'cung tử tức', 'con cái'],
    topic: PALACE_TOPICS['Tử Tức'],
    beginner:
      'Cung Tử Tức phản ánh nhân duyên, cách nuôi dạy và sự tương tác với con cái, học trò hoặc thế hệ kế cận. Cung này cũng gợi mở về sản phẩm sáng tạo và dự án tâm huyết.',
    advanced:
      'Tam phương tứ chính gồm Tử Tức – Phụ Mẫu – Nô Bộc và Điền Trạch (xung chiếu), Giáp Tài Bạch và Phu Thê. Khi Vô Chính Diệu mượn chính tinh Điền Trạch xung chiếu; xét cân bằng Âm – Dương của sao thủ, sao cô/quả hay đào/hồng cùng Tuần/Triệt để đọc nếp gắn kết gia đình.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Phu Thê',
    slug: 'phu-the',
    aliases: ['phối', 'cung phu thê', 'hôn nhân', 'phu', 'thê'],
    topic: PALACE_TOPICS['Phu Thê'],
    beginner:
      'Cung Phu Thê mô tả cách nhìn về tình yêu, kỳ vọng trong hôn nhân và đặc điểm thường gặp ở người bạn đời. Xem cung này cần kết hợp với cung Mệnh, Phúc Đức và Quan Lộc.',
    advanced:
      'Tam phương tứ chính gồm Phu Thê – Phúc Đức – Thiên Di và Quan Lộc (xung chiếu), Giáp Tử Tức và Huynh Đệ. Trục Phu – Quan cho thấy mối tác động hai chiều giữa hôn nhân và sự nghiệp; khi Vô Chính Diệu mượn chính tinh Quan Lộc xung chiếu, đối chiếu Đào Hoa/Hồng Loan, Cô Thần/Quả Tú và Hóa Kỵ để đọc mô thức giao tiếp.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Huynh Đệ',
    slug: 'huynh-de',
    aliases: ['huynh', 'cung huynh đệ', 'anh chị em'],
    topic: PALACE_TOPICS['Huynh Đệ'],
    beginner:
      'Cung Huynh Đệ phản ánh mối quan hệ với anh chị em ruột và những người đồng hành ngang hàng thân cận. Cung này nằm sát Mệnh và Điền Trạch nên cũng cho thấy sự tương trợ xung quanh.',
    advanced:
      'Tam phương tứ chính gồm Huynh Đệ – Điền Trạch – Tật Ách và Nô Bộc (xung chiếu), Giáp Phu Thê và Mệnh. Trong phân tích cổ truyền, Huynh Đệ còn được gọi là cung tài khố phụ trợ cho Tài Bạch và Điền Trạch; khi Vô Chính Diệu mượn chính tinh Nô Bộc xung chiếu và kiểm tra Nhị hợp.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thân',
    slug: 'than',
    aliases: ['cung thân', 'an thân', 'thân cư'],
    topic: 'Trọng tâm hành động và chuyển dịch khuynh hướng sau giai đoạn trưởng thành',
    beginner:
      'Cung Thân không phải một cung riêng mà đóng chung vào một trong sáu cung Mệnh, Phúc Đức, Quan Lộc, Thiên Di, Tài Bạch hoặc Phu Thê. Nếu Mệnh là điểm xuất phát ban đầu, thì Thân cho biết lĩnh vực một người dồn tâm sức nhiều hơn khi trưởng thành.',
    advanced:
      'An Thân bằng cách khởi Dần đếm thuận tháng sinh rồi đếm thuận giờ sinh (ngược chiều giờ so với an Mệnh), nên luôn cư tại một trong sáu cung Mệnh – Phúc – Quan – Di – Tài – Phối. Luận đoán hậu vận cần đọc song song Tam phương tứ chính của cả cung Mệnh lẫn cung có Thân, đối chiếu sao Chủ Thân, Tuần/Triệt và Đại Vận trung niên.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
];

const PALACE_INDEX = new Map<string, PalaceKnowledge>();
for (const entry of PALACE_KNOWLEDGE) {
  PALACE_INDEX.set(foldText(entry.name), entry);
  PALACE_INDEX.set(foldText(entry.slug), entry);
  for (const alias of entry.aliases) {
    PALACE_INDEX.set(foldText(alias), entry);
  }
}

export function findPalaceKnowledge(nameOrAlias: string): PalaceKnowledge | null {
  const key = foldText(nameOrAlias).replace(/^(?:cung)\s+/, '');
  return PALACE_INDEX.get(key) ?? PALACE_INDEX.get(foldText(nameOrAlias)) ?? null;
}
