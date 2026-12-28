import type { Element } from '../types';

export type KnowledgeLevel = 'beginner' | 'advanced';

export interface StarKnowledge {
  name: string;
  slug: string;
  aliases: string[];
  category:
    | 'chinh_tinh'
    | 'cat_tinh'
    | 'hung_tinh'
    | 'tu_hoa'
    | 'void'
    | 'trang_sinh'
    | 'annual'
    | 'special';
  element: Element | null;
  yinYang: 'Dương' | 'Âm' | null;
  group:
    | 'Bắc Đẩu'
    | 'Nam Đẩu'
    | 'Trung Thiên'
    | 'Phụ Tinh'
    | 'Vòng Thái Tuế'
    | 'Vòng Lộc Tồn'
    | 'Vòng Tràng Sinh'
    | 'Sao Lưu'
    | 'Không Vong'
    | 'Đặc Biệt';
  nature: string;
  beginner: string;
  advanced: string;
  ruleId: string;
  source: string;
}

const PRIMARY_SOURCE = 'Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang';
const ANNUAL_SOURCE = 'Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang (quy chuẩn sao lưu v2.1.0)';

const slugify = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const foldExact = (value: string) =>
  value
    .replace(/[*_`]+/g, '')
    .trim()
    .toLowerCase()
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .replace(/^sao\s+/, '')
    .replace(/hỉ/g, 'hỷ')
    .replace(/^lưu\s+(?!hà\b)/, 'l.')
    .replace(/^l\.\s*/, 'l.');

const foldLoose = (value: string) =>
  foldExact(value)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd');

export const STAR_KNOWLEDGE: readonly StarKnowledge[] = [
  // ==================== 14 CHÍNH TINH ====================
  {
    name: 'Tử Vi',
    slug: 'tu-vi',
    aliases: ['đế tinh'],
    category: 'chinh_tinh',
    element: 'tho',
    yinYang: 'Dương',
    group: 'Bắc Đẩu',
    nature: 'Đế tinh, tôn quý, chủ trì và điều phối',
    beginner:
      'Tử Vi là chính tinh đứng đầu hệ thống sao, biểu trưng cho sự chững chạc, tinh thần tự chủ và vai trò điều phối. Người có Tử Vi ở Mệnh thường coi trọng thể diện và trật tự.',
    advanced:
      'Dương Thổ, chủ quan lộc; cần Tả Phù – Hữu Bật, Khôi – Việt, Xương – Khúc phò tá để phát huy thế Quân Thần Khánh Hội. Đứng một mình thiếu cát tinh dễ thành cô quân; ưa gặp Thiên Phủ, Thiên Tướng hơn sát tinh trùng phùng.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Cơ',
    slug: 'thien-co',
    aliases: ['cơ', 'thiện tinh'],
    category: 'chinh_tinh',
    element: 'moc',
    yinYang: 'Âm',
    group: 'Nam Đẩu',
    nature: 'Mưu lược, linh hoạt, tư duy phân tích',
    beginner:
      'Thiên Cơ đại diện cho sự nhanh nhạy, khả năng phân tích và thích nghi trước thay đổi. Hợp với vai trò tham mưu, kỹ thuật, giáo dục hoặc lập kế hoạch.',
    advanced:
      'Âm Mộc, chủ huynh đệ và cơ biến; thuộc bộ Cơ Nguyệt Đồng Lương. Nhạy cảm với Hóa Kỵ (dễ suy nghĩ quá mức) và sát tinh (dễ phân tâm, thay đổi hướng đi). Miếu vượng ở Tý/Ngọ/Thìn/Tuất tùy tổ hợp.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thái Dương',
    slug: 'thai-duong',
    aliases: ['nhật', 'mặt trời'],
    category: 'chinh_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Trung Thiên',
    nature: 'Quang minh, cống hiến, trách nhiệm xã hội',
    beginner:
      'Thái Dương tượng trưng cho ánh sáng, sự minh bạch, nhiệt huyết và vai trò gánh vác vì tập thể. Khi ở cung sáng sủa thường thuận cho danh tiếng và công việc hướng ngoại.',
    advanced:
      'Dương Hỏa, chủ quan lộc và đại diện cho cha/nam giới trong nhà. Rất coi trọng vị trí ban ngày (Dần đến Ngọ) so với ban đêm (Thân đến Tý); kỵ Hóa Kỵ che mờ nhưng ưa gặp Cự Môn sáng tạo thế Cự Nhật đồng lâm hoặc Nhật chiếu lôi môn.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Vũ Khúc',
    slug: 'vu-khuc',
    aliases: ['vũ', 'tài tinh'],
    category: 'chinh_tinh',
    element: 'kim',
    yinYang: 'Âm',
    group: 'Bắc Đẩu',
    nature: 'Cương nghị, thực tế, quản trị tài chính',
    beginner:
      'Vũ Khúc là chính tinh gắn với tiền bạc, kỷ luật và khả năng hành động quyết đoán. Người mang sao này thường coi trọng kết quả cụ thể và sự tự lập.',
    advanced:
      'Âm Kim, chủ tài bạch; mang tính cô khắc nên ở Phu Thê hay Phúc Đức cần mềm hóa bằng cát tinh. Ưa Hóa Lộc, Lộc Tồn, Thiên Phủ và Tả Hữu; khi đi cùng Hỏa Linh ở tứ mộ có thể gợi thế bứt phá nhưng cần kiểm soát rủi ro.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Đồng',
    slug: 'thien-dong',
    aliases: ['đồng', 'phúc tinh'],
    category: 'chinh_tinh',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Nam Đẩu',
    nature: 'Ôn hòa, phúc hậu, thích trải nghiệm và đổi mới',
    beginner:
      'Thiên Đồng tượng trưng cho sự mềm mỏng, dễ gần, giàu lòng cảm thông và tinh thần thoải mái. Sao này thường tìm sự cân bằng giữa công việc và đời sống tinh thần.',
    advanced:
      'Dương Thủy, chủ phúc đức; nằm trong bộ Cơ Nguyệt Đồng Lương. Khởi đầu đôi khi thiếu tính kiên định nên cần gặp thử thách hợp mức (Kình/Hóa Quyền/Khoa) hoặc cát tinh nâng đỡ để trưởng thành rõ rệt hơn.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Liêm Trinh',
    slug: 'liem-trinh',
    aliases: ['liêm', 'tù tinh'],
    category: 'chinh_tinh',
    element: 'hoa',
    yinYang: 'Âm',
    group: 'Bắc Đẩu',
    nature: 'Nguyên tắc, kỷ luật, giàu nhiệt tâm nhưng nhạy cảm',
    beginner:
      'Liêm Trinh phản ánh tính thẳng thắn, nguyên tắc và ý thức trách nhiệm cao. Sao này cũng mang nét nghệ thuật và sự sâu sắc trong cảm xúc khi phối hợp tốt với cát tinh.',
    advanced:
      'Âm Hỏa, kiêm chủ quan lộc lẫn thứ đào hoa; thuộc bộ Sát Phá Liêm Tham và Tử Phủ Vũ Tướng (tại Tý/Ngọ). Khi miếu vượng dễ phát về quản trị, pháp chế; khi hãm gặp Hóa Kỵ hoặc Hình Kỵ cần thận trọng tranh chấp và giấy tờ.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Phủ',
    slug: 'thien-phu',
    aliases: ['phủ', 'tài khố'],
    category: 'chinh_tinh',
    element: 'tho',
    yinYang: 'Dương',
    group: 'Nam Đẩu',
    nature: 'Bao dung, cẩn trọng, tích lũy và giữ gìn nguồn lực',
    beginner:
      'Thiên Phủ được ví như kho báu, biểu trưng cho tính ổn định, khả năng quản lý tài sản và sự độ lượng. Người có Thiên Phủ thường thích xây dựng nền tảng vững chắc.',
    advanced:
      'Dương Thổ, đối xứng Tử Vi qua trục Dần – Thân; chủ tài khố và điền trạch. Kỵ "phủ phùng không" (gặp Tuần/Triệt/Không Kiếp làm giảm tính tụ tài), ưa hội Lộc Tồn, Hóa Lộc, Thiên Tướng (Phủ Tướng triều viên).',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thái Âm',
    slug: 'thai-am',
    aliases: ['nguyệt', 'mặt trăng'],
    category: 'chinh_tinh',
    element: 'thuy',
    yinYang: 'Âm',
    group: 'Trung Thiên',
    nature: 'Tinh tế, sâu lắng, điền sản và tài lộc mềm',
    beginner:
      'Thái Âm tượng trưng cho mặt trăng, sự dịu dàng, trí tưởng tượng và năng lực tích lũy âm thầm. Sao này gắn chặt với đời sống tinh thần, nhà cửa và mẹ/nữ giới trong nhà.',
    advanced:
      'Âm Thủy, chủ điền trạch và tài bạch; thuộc bộ Cơ Nguyệt Đồng Lương. Đặc biệt ưa đóng ban đêm (Dậu đến Sửu), nổi bật ở cách Nguyệt Lãng Thiên Môn (Tý) và Nhật Nguyệt tịnh minh. Hãm gặp Hóa Kỵ/sát tinh dễ lo nghĩ nội tâm.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Tham Lang',
    slug: 'tham-lang',
    aliases: ['tham'],
    category: 'chinh_tinh',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Bắc Đẩu',
    nature: 'Năng động, quảng giao, đa tài và ham khám phá',
    beginner:
      'Tham Lang là sao của giao tiếp xã hội, sức sáng tạo, sự linh hoạt và mong muốn trải nghiệm rộng. Người có Tham Lang thường dễ thích nghi với môi trường mới.',
    advanced:
      'Engine ghi ngũ hành Thủy (cổ thư còn ghi Dương Mộc đới Thủy); thuộc nhóm Sát Phá Liêm Tham và chính đào hoa. Tọa Thìn/Tuất/Sửu/Mùi thường đằm tính hơn; gặp Hỏa/Linh có sức bật mạnh nhưng dễ dao động nếu thiếu tiết chế.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Cự Môn',
    slug: 'cu-mon',
    aliases: ['cự', 'ám tinh'],
    category: 'chinh_tinh',
    element: 'thuy',
    yinYang: 'Âm',
    group: 'Bắc Đẩu',
    nature: 'Phản biện, ngôn ngữ, chiều sâu nghiên cứu',
    beginner:
      'Cự Môn đại diện cho lời nói, khả năng lập luận, óc quan sát và tinh thần đặt câu hỏi. Hợp với nghề tư vấn, giảng dạy, luật pháp, truyền thông hoặc nghiên cứu.',
    advanced:
      'Âm Thủy, chủ khẩu thiệt và biện thuyết; rất nhạy với Thái Dương và Hóa Quyền/Lộc/Khoa giúp hóa giải tính ám. Nổi tiếng với các cách Cự Nhật Dần/Thân và Thạch Trung Ẩn Ngọc (Tý/Ngọ có Khoa/Quyền/Lộc và Tuần/Triệt tùy trường hợp).',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Tướng',
    slug: 'thien-tuong',
    aliases: ['tướng', 'ấn tinh'],
    category: 'chinh_tinh',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Nam Đẩu',
    nature: 'Chính trực, hỗ trợ, giữ uy tín và khuôn phép',
    beginner:
      'Thiên Tướng ví như người cầm ấn, đề cao sự công bằng, trung thực và tinh thần tương trợ. Thường được tin cậy trong vai trò điều phối, hành chính hoặc chăm sóc cộng đồng.',
    advanced:
      'Dương Thủy, chủ quan lộc và ấn tín; thuộc bộ Tử Phủ Vũ Tướng. Tính chất phụ thuộc mạnh vào hai cung giáp kề (Tài ấm giáp ấn vs Hình kỵ giáp ấn) và rất cần tránh Triệt/Tuần làm giảm uy tín thực thi.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Lương',
    slug: 'thien-luong',
    aliases: ['lương', 'ấm tinh'],
    category: 'chinh_tinh',
    element: 'moc',
    yinYang: 'Âm',
    group: 'Nam Đẩu',
    nature: 'Che chở, điềm đạm, chuẩn mực và cố vấn',
    beginner:
      'Thiên Lương mang hình ảnh người thầy hoặc người bảo hộ điềm tĩnh, sống nguyên tắc và sẵn lòng giúp đỡ người khác. Sao này hợp với y tế, giáo dục, giám sát hoặc tư vấn.',
    advanced:
      'Thổ/Mộc theo các bản in (engine ghi Mộc), chủ ấm phúc và giải ách; thuộc bộ Cơ Nguyệt Đồng Lương. Tọa Tý/Ngọ sáng sủa, gặp Văn Xương – Khúc – Khôi – Việt – Khoa thuận đường học thuật; kỵ quá nhiều sát tinh gây cố chấp.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thất Sát',
    slug: 'that-sat',
    aliases: ['sát'],
    category: 'chinh_tinh',
    element: 'kim',
    yinYang: 'Dương',
    group: 'Nam Đẩu',
    nature: 'Bản lĩnh, tiên phong, chịu áp lực và quyết liệt',
    beginner:
      'Thất Sát tượng trưng cho tinh thần dám nghĩ dám làm, độc lập và quyết đoán khi đối diện thử thách. Hợp với môi trường cần hành động nhanh và trách nhiệm rõ ràng.',
    advanced:
      'Dương Kim, tướng tinh thuộc bộ Sát Phá Liêm Tham; luôn đối diện Thiên Phủ. Sáng tại Dần/Thân/Tý/Ngọ (Thất Sát triều đẩu / ngưỡng đẩu); cần cát tinh điều tiết để tránh nóng vội, quá tải hoặc xung đột không cần thiết.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Phá Quân',
    slug: 'pha-quan',
    aliases: ['phá', 'hao tinh'],
    category: 'chinh_tinh',
    element: 'thuy',
    yinYang: 'Âm',
    group: 'Bắc Đẩu',
    nature: 'Đổi mới, phá cũ lập mới, tiên phong cải cách',
    beginner:
      'Phá Quân đại diện cho tinh thần cải tiến, không ngại làm lại từ đầu và sẵn sàng thay đổi lối mòn. Người có Phá Quân thường học nhanh qua trải nghiệm thực tế.',
    advanced:
      'Âm Thủy, chủ hao và cải cách; thuộc bộ Sát Phá Liêm Tham. Miếu ở Tý/Ngọ; ưa Hóa Lộc/Hóa Quyền giúp việc cải cách có định hướng và thành quả, kỵ hội nhiều hao tinh/sát tinh làm tiêu tốn nguồn lực liên tục.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },

  // ==================== TỨ HÓA ====================
  {
    name: 'Hóa Lộc',
    slug: 'hoa-loc',
    aliases: ['lộc'],
    category: 'tu_hoa',
    element: 'moc',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Khởi mở nguồn lực, duyên lành và dòng chảy thuận lợi',
    beginner:
      'Hóa Lộc cho biết lĩnh vực dễ mở ra cơ hội, sự hanh thông và khả năng tạo giá trị tự nhiên. Đây là một trong bốn sao biến đổi quan trọng (Tứ Hóa).',
    advanced:
      'An theo Thiên Can năm sinh, đại vận hoặc năm xem theo bảng Nam phái Thái Thứ Lang. Ưa hợp cùng Lộc Tồn (Song Lộc) hoặc Thiên Mã (Lộc Mã giao trì); kỵ Tuần/Triệt/Không Kiếp làm đứt đoạn tính tích lũy.',
    ruleId: 'stars.tu_hoa_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Hóa Quyền',
    slug: 'hoa-quyen',
    aliases: ['quyền'],
    category: 'tu_hoa',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Chủ động, quyền hạn, năng lực điều hành',
    beginner:
      'Hóa Quyền tăng cường sự tự tin, tính chủ động và khả năng nắm bắt vai trò lãnh đạo tại cung nó đóng. Cần chú ý lắng nghe để tránh cứng nhắc.',
    advanced:
      'An theo Thiên Can (Nam phái); nâng cao tính thực thi của chính tinh đi kèm và hóa giải bớt tính thụ động của Thiên Đồng hay Cự Môn. Đi cùng Hóa Kỵ hoặc sát tinh dễ tạo áp lực kiểm soát.',
    ruleId: 'stars.tu_hoa_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Hóa Khoa',
    slug: 'hoa-khoa',
    aliases: ['khoa'],
    category: 'tu_hoa',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Tri thức, uy tín chuyên môn và khả năng hóa giải',
    beginner:
      'Hóa Khoa tượng trưng cho sự minh mẫn, học hành thuận lợi, danh tiếng tốt và khả năng giải quyết khó khăn bằng hiểu biết.',
    advanced:
      'An theo Thiên Can (Nam phái; can Canh theo Thái Âm, can Nhâm theo Tả Phù). Đóng vai trò đệ nhất giải thần khi kết hợp với sao khác; hội đủ Khoa – Quyền – Lộc tạo cách Tam Kỳ Gia Hội.',
    ruleId: 'stars.tu_hoa_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Hóa Kỵ',
    slug: 'hoa-ky',
    aliases: ['kỵ'],
    category: 'tu_hoa',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Vướng mắc, trăn trở, tập trung cao độ nhưng dễ hiểu lầm',
    beginner:
      'Hóa Kỵ nhắc nhở về điểm dễ phát sinh khúc mắc, suy nghĩ nhiều hoặc giao tiếp chưa trọn ý ở cung nó đóng. Nếu rèn tính kiên nhẫn, đây lại là động lực đào sâu chuyên môn.',
    advanced:
      'An theo Thiên Can (Nam phái); không nên hiểu một chiều là xấu. Với Thái Âm/Thái Dương miếu hoặc Cự Môn/Liêm Trinh gặp Hóa Quyền/Khoa, Hóa Kỵ có thể biểu hiện sự tỉ mỉ hoặc phản biện sắc bén; ngược lại gặp Hình/Riêu/Không Kiếp cần cẩn trọng tranh chấp.',
    ruleId: 'stars.tu_hoa_nam_phai',
    source: PRIMARY_SOURCE,
  },

  // ==================== CÁT TINH & PHỤ TINH TỐT (49 trong GOOD trừ 3 Tứ Hóa = 46) ====================
  {
    name: 'Tả Phù',
    slug: 'ta-phu',
    aliases: ['tả'],
    category: 'cat_tinh',
    element: 'tho',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Trợ lực, đồng hành và hỗ trợ từ tập thể',
    beginner:
      'Tả Phù thuộc nhóm Lục Cát, tượng trưng cho sự giúp đỡ của bạn bè, cộng sự và môi trường xung quanh.',
    advanced:
      'An theo tháng sinh âm lịch; luôn đối chiếu cùng Hữu Bật để xét thế đồng cung, hội chiếu hoặc Giáp Mệnh. Phù tá đắc lực cho Tử Vi, Thiên Phủ, Vũ Khúc và nhận Hóa Khoa ở tuổi Nhâm theo Nam phái.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Hữu Bật',
    slug: 'huu-bat',
    aliases: ['hữu', 'bật'],
    category: 'cat_tinh',
    element: 'tho',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Mưu trợ, tinh tế và hỗ trợ kín đáo',
    beginner:
      'Hữu Bật đi cặp với Tả Phù trong nhóm Lục Cát, đại diện cho sự linh hoạt, khéo léo và trợ lực hậu phương.',
    advanced:
      'An theo tháng sinh ngược chiều Tả Phù; nhận Hóa Khoa ở tuổi Mậu. Cùng Tả Phù giáp Mệnh/Tử Vi hoặc hội chiếu giúp tăng tính vững chãi cho tam phương tứ chính.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Văn Xương',
    slug: 'van-xuong',
    aliases: ['xương'],
    category: 'cat_tinh',
    element: 'kim',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Học thuật, văn chương, tư duy cấu trúc',
    beginner:
      'Văn Xương thuộc Lục Cát, chủ về khả năng học tập, viết lách, trình bày mạch lạc và khiếu thẩm mỹ.',
    advanced:
      'An theo giờ sinh âm lịch; phối hợp Văn Khúc, Hóa Khoa và Khôi Việt. Tuổi Bính nhận Hóa Khoa, tuổi Tân nhận Hóa Kỵ; cần thận trọng tổ hợp Xương/Khúc + Hóa Kỵ khi ký kết giấy tờ.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Văn Khúc',
    slug: 'van-khuc',
    aliases: ['khúc'],
    category: 'cat_tinh',
    element: 'thuy',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Tài hoa, diễn đạt, nghệ thuật và ứng biến',
    beginner:
      'Văn Khúc đi đôi với Văn Xương, thiên về năng khiếu nghệ thuật, sự nhạy bén ngôn từ và sức hấp dẫn tự nhiên.',
    advanced:
      'An theo giờ sinh thuận chiều; nhận Hóa Khoa ở tuổi Tân và Hóa Kỵ ở tuổi Kỷ. Khi gặp Xương/Khoa/Tả/Hữu thuận cho nghiên cứu sáng tạo; gặp Riêu/Đào/Kỵ cần giữ sự rạch ròi trong cảm xúc.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Khôi',
    slug: 'thien-khoi',
    aliases: ['khôi', 'dương quý nhân'],
    category: 'cat_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Quý nhân, nâng đỡ trực tiếp, tinh thần dẫn đầu',
    beginner:
      'Thiên Khôi là sao quý nhân trong Lục Cát, gợi ý sự giúp đỡ kịp thời từ bề trên, thầy cô hoặc cơ hội học tập tốt.',
    advanced:
      'An theo Thiên Can năm sinh. Lưu ý dị bản can Canh: mặc định Nam phái giữ bản mệnh tại Ngọ (theo khẩu quyết "Canh Tân phùng mã hổ"), trong khi một số trường phái chọn Sửu.',
    ruleId: 'stars.khoi_viet_canh',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Việt',
    slug: 'thien-viet',
    aliases: ['việt', 'âm quý nhân'],
    category: 'cat_tinh',
    element: 'hoa',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Quý nhân thầm lặng, cơ hội đúng lúc',
    beginner:
      'Thiên Việt đi cặp với Thiên Khôi, biểu thị sự hỗ trợ thuận duyên trong học vấn, công việc và giao tiếp xã hội.',
    advanced:
      'An theo Thiên Can năm sinh, hợp thành cách Tọa Quý Hướng Quý khi Khôi – Việt đóng ở trục Mệnh – Thiên Di hoặc tam hợp. Với can Canh có tùy chọn trường phái Dần (mặc định bản mệnh) hoặc Mùi.',
    ruleId: 'stars.khoi_viet_canh',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Lộc Tồn',
    slug: 'loc-ton',
    aliases: ['lộc bác sĩ'],
    category: 'cat_tinh',
    element: 'tho',
    yinYang: 'Dương',
    group: 'Vòng Lộc Tồn',
    nature: 'Tích lũy, thận trọng, giữ gìn nguồn lực',
    beginner:
      'Lộc Tồn tượng trưng cho sự ổn định về tài chính, tính cẩn trọng và khả năng tích góp lâu dài.',
    advanced:
      'Khởi đầu vòng Bác Sĩ, luôn bị Kình Dương (trước 1 cung) và Đà La (sau 1 cung) giáp kề. Ưa hợp Hóa Lộc (Song Lộc), Thiên Mã (Lộc Mã), Thiên Phủ; tránh bị Không Kiếp, Tuần hoặc Triệt xung phá.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Bác Sĩ',
    slug: 'bac-si',
    aliases: [],
    category: 'cat_tinh',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Vòng Lộc Tồn',
    nature: 'Thông tuệ, hiểu biết và ứng xử có chừng mực',
    beginner:
      'Bác Sĩ là sao mang nghĩa học hỏi, hiểu biết sâu và khả năng xoay xở khéo léo trong công việc.',
    advanced:
      'Luôn đồng cung với Lộc Tồn, mở đầu vòng 12 sao Bác Sĩ đi thuận/nghịch tùy Âm Dương Nam Nữ. Góp phần tăng nét điềm tĩnh, minh mẫn cho cung đồng cung.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Lực Sĩ',
    slug: 'luc-si',
    aliases: [],
    category: 'cat_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Vòng Lộc Tồn',
    nature: 'Sức bền, nỗ lực thực thi và năng lượng dồi dào',
    beginner:
      'Lực Sĩ thể hiện sự siêng năng, sức chịu đựng tốt và tinh thần dấn thân khi bắt tay vào việc.',
    advanced:
      'Sao thứ 2 của vòng Lộc Tồn – Bác Sĩ; đồng cung với Kình Dương hoặc Đà La tùy chiều an vòng. Kết hợp Kình Dương thường gợi ý sức làm việc mạnh nhưng cần quản lý thời gian nghỉ ngơi.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thanh Long',
    slug: 'thanh-long',
    aliases: [],
    category: 'cat_tinh',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Vòng Lộc Tồn',
    nature: 'Tín hiệu thuận lợi, thanh nhã và cởi mở',
    beginner:
      'Thanh Long mang lại sắc thái tích cực, sự duyên dáng và dễ gặp điều vui nhỏ trong giao tiếp.',
    advanced:
      'Sao thứ 3 của vòng Bác Sĩ; đóng ở Tứ Mộ hoặc gặp Hóa Kỵ ở một số trục có thể gợi sự bứt phá sau chờ đợi (theo phú cổ "Thanh Long cư Thìn Tuất"). Vẫn phải đặt trong tổng thể chính tinh.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Tướng Quân',
    slug: 'tuong-quan',
    aliases: [],
    category: 'cat_tinh',
    element: 'moc',
    yinYang: 'Dương',
    group: 'Vòng Lộc Tồn',
    nature: 'Quyết đoán, tinh thần trách nhiệm và tự chủ',
    beginner:
      'Tướng Quân gợi hình ảnh người dám đứng ra gánh vác, thẳng thắn và giàu ý chí hành động.',
    advanced:
      'Sao thứ 6 của vòng Bác Sĩ; thường hội Ấn/Phù (Binh – Hình – Tướng – Ấn). Cần tiết chế sự nóng nảy khi đi cùng sát tinh hoặc tránh hiểu lầm về quyền hạn.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Tấu Thư',
    slug: 'tau-thu',
    aliases: [],
    category: 'cat_tinh',
    element: 'kim',
    yinYang: 'Âm',
    group: 'Vòng Lộc Tồn',
    nature: 'Ngôn từ, giấy tờ, khả năng thuyết phục và thẩm mỹ',
    beginner:
      'Tấu Thư hỗ trợ kỹ năng viết lách, trình bày mạch lạc, làm việc với văn bản và truyền đạt ý tưởng.',
    advanced:
      'Sao thứ 7 của vòng Bác Sĩ; rất hợp đi cùng Xương – Khúc, Hóa Khoa, Thái Dương, Cự Môn hoặc Đường Phù để tăng hiệu quả học thuật, truyền thông.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Hỷ Thần',
    slug: 'hy-than',
    aliases: ['hỉ thần'],
    category: 'cat_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Vòng Lộc Tồn',
    nature: 'Niềm vui, lạc quan và năng lượng hòa khí',
    beginner:
      'Hỷ Thần đem lại sự tươi vui, giúp tinh thần nhẹ nhàng và tạo không khí dễ chịu trong gia đạo hay công việc.',
    advanced:
      'Sao thứ 9 của vòng Bác Sĩ; hỗ trợ tốt cho cung Phu Thê, Tử Tức và Phúc Đức khi gặp Đào – Hồng – Thiên Hỷ. Mức độ tác động phụ thuộc chính tinh.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiếu Dương',
    slug: 'thieu-duong',
    aliases: [],
    category: 'cat_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Vòng Thái Tuế',
    nature: 'Sáng sủa, thông minh, thiện ý và hướng thượng',
    beginner:
      'Thiếu Dương gợi sự lanh lợi, nhanh nhạy, biết phân biệt đúng sai và có thái độ tích cực với cuộc sống.',
    advanced:
      'Sao thứ 2 của vòng Thái Tuế, thường đứng cạnh Thiên Không và thuộc tam hợp Dương – Tử – Phúc. Khi đóng cùng sao cát giúp tăng sáng suốt; gặp Thiên Không nhắc giữ tâm khiêm tốn.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiếu Âm',
    slug: 'thieu-am',
    aliases: [],
    category: 'cat_tinh',
    element: 'thuy',
    yinYang: 'Âm',
    group: 'Vòng Thái Tuế',
    nature: 'Dịu dàng, nhẫn nại, nhân hậu và kín đáo',
    beginner:
      'Thiếu Âm biểu hiện sự mềm mỏng, biết nhường nhịn và sống tình cảm với người xung quanh.',
    advanced:
      'Sao thứ 4 của vòng Thái Tuế, thuộc tam hợp Âm – Long – Trực. Hỗ trợ điều hòa các sao nóng nảy, thuận khi làm việc cần sự kiên nhẫn và chăm sóc.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Long Đức',
    slug: 'long-duc',
    aliases: [],
    category: 'cat_tinh',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Vòng Thái Tuế',
    nature: 'Đức độ, bao dung và hóa giải nhẹ nhàng',
    beginner:
      'Long Đức tượng trưng cho tấm lòng nhân ái, cư xử chừng mực và dễ nhận được thiện cảm từ mọi người.',
    advanced:
      'Sao thứ 8 của vòng Thái Tuế, thuộc tam hợp Âm – Long – Trực. Đóng vai trò hỗ trợ tinh thần nhẫn nhịn và giảm bớt tính căng thẳng khi gặp hung tinh.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Phúc Đức',
    slug: 'phuc-duc-sao',
    aliases: ['sao phúc đức'],
    category: 'cat_tinh',
    element: 'tho',
    yinYang: 'Dương',
    group: 'Vòng Thái Tuế',
    nature: 'Lương thiện, tôn trọng nền nếp và tinh thần phụng sự',
    beginner:
      'Sao Phúc Đức (khác với cung Phúc Đức) đại diện cho nếp sống ngay thẳng, hay nghĩ cho người khác và mong muốn an ổn.',
    advanced:
      'Sao thứ 10 của vòng Thái Tuế, nằm trong tam hợp Đào – Không – Sát hoặc Dương – Tử – Phúc tùy cách gọi; luôn đi cặp với Thiên Đức để tăng năng lực hóa giải mềm.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Trực Phù',
    slug: 'truc-phu',
    aliases: [],
    category: 'cat_tinh',
    element: 'kim',
    yinYang: 'Dương',
    group: 'Vòng Thái Tuế',
    nature: 'Chính trực, thật thà, chịu phần thiệt để giữ hòa khí',
    beginner:
      'Trực Phù cho thấy nét tính cách ngay thẳng, trung thực và ít toan tính khi đối xử với người thân quen.',
    advanced:
      'Sao thứ 12 của vòng Thái Tuế, thuộc tam hợp Âm – Long – Trực (luôn trước Thái Tuế 1 cung). Hỗ trợ sự bền bỉ nhưng dễ mang tâm lý nhường nhịn quá mức.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Đức',
    slug: 'thien-duc',
    aliases: [],
    category: 'cat_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Thiện tâm, giải trừ hiểu lầm và giữ phẩm hạnh',
    beginner:
      'Thiên Đức gợi ý sự hiền hòa, ngay thẳng và khả năng tự điều chỉnh để vượt qua va chạm nhẹ nhàng.',
    advanced:
      'An theo chi năm sinh (đồng cung Phúc Đức vòng Thái Tuế), phối hợp Nguyệt Đức tạo bộ Thiên – Nguyệt Đức nâng đỡ các cung Phúc, Mệnh, Tật, Phu Thê.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Nguyệt Đức',
    slug: 'nguyet-duc',
    aliases: [],
    category: 'cat_tinh',
    element: 'hoa',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Nhân hậu, tinh tế và điều hòa xung đột',
    beginner:
      'Nguyệt Đức biểu trưng cho lòng cảm thông, sự khéo léo trong cách cư xử và tinh thần hướng thiện.',
    advanced:
      'An theo chi năm sinh (đồng cung Tử Phù), hợp chiếu Thiên Đức. Khi đứng cạnh sát tinh giúp làm dịu phần nào sự gay gắt trong phản ứng.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Đào Hoa',
    slug: 'dao-hoa',
    aliases: ['đào'],
    category: 'cat_tinh',
    element: 'moc',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Sức hút cá nhân, thẩm mỹ và duyên giao tiếp',
    beginner:
      'Đào Hoa đại diện cho nét duyên dáng, khả năng kết nối xã hội và cảm quan nghệ thuật sớm bộc lộ.',
    advanced:
      'An theo tam hợp chi năm (tại Tứ Bại: Tý/Ngọ/Mão/Dậu). Phối hợp Hồng Loan – Thiên Hỷ thành bộ Đào Hồng Hỷ; đi cùng Thiên Riêu hoặc Hóa Kỵ đòi hỏi giữ ranh giới tình cảm rõ ràng.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Hồng Loan',
    slug: 'hong-loan',
    aliases: ['hồng'],
    category: 'cat_tinh',
    element: 'thuy',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Nhân duyên, hỷ sự và nét tinh tế tình cảm',
    beginner:
      'Hồng Loan tượng trưng cho sự dịu dàng, duyên lành trong tình cảm và những dịp vui gia đình.',
    advanced:
      'An theo chi năm sinh, luôn xung chiếu với Thiên Hỷ. Đóng ở Mệnh/Phu Thê/Phúc Đức thường thuận cho kết nối; cần xét toàn cục khi gặp Cô Thần, Quả Tú hay Hóa Kỵ.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Hỷ',
    slug: 'thien-hy',
    aliases: ['thiên hỉ', 'hỷ'],
    category: 'cat_tinh',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Tin vui, lạc quan và năng lượng tích cực',
    beginner:
      'Thiên Hỷ mang sắc thái tươi sáng, vui vẻ và hỗ trợ tinh thần thoải mái trong giao tiếp, gia đình.',
    advanced:
      'Luôn đối cung với Hồng Loan. Khi hội chiếu Đào Hoa – Hồng Loan tạo bộ Đào Hồng Hỷ thường nhắc tới duyên kết nối và không khí hân hoan trong Đại Vận/Tiểu Hạn.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Long Trì',
    slug: 'long-tri',
    aliases: ['long'],
    category: 'cat_tinh',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Thanh lịch, năng khiếu và sự chỉn chu',
    beginner:
      'Long Trì đi cặp với Phượng Các, gợi nét lịch thiệp, sự tinh tế trong sinh hoạt và khả năng cảm thụ nghệ thuật.',
    advanced:
      'An theo chi năm sinh (thuận từ Thìn), thường phối hợp Phượng Các – Bạch Hổ – Hoa Cái (Tứ Linh). Ở Điền Trạch hay Mệnh hỗ trợ thẩm mỹ nơi ở và phong thái giao tiếp.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Phượng Các',
    slug: 'phuong-cac',
    aliases: ['phượng'],
    category: 'cat_tinh',
    element: 'tho',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Trang nhã, cầu toàn và có gu thẩm mỹ',
    beginner:
      'Phượng Các tượng trưng cho sự thanh nhã, coi trọng hình thức chỉn chu và đời sống tinh thần phong phú.',
    advanced:
      'An theo chi năm sinh (nghịch từ Tuất), luôn đồng cung với Giải Thần. Khi hội đủ Long – Phượng – Hổ – Cái tạo thế Tứ Linh, hỗ trợ uy tín và gu làm việc bài bản.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Giải Thần',
    slug: 'giai-than',
    aliases: ['giải'],
    category: 'cat_tinh',
    element: 'moc',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Hóa giải, giảm căng thẳng và tìm lối thoát',
    beginner:
      'Giải Thần giúp làm dịu bớt các va chạm và gợi ý sự hỗ trợ tinh thần khi gặp việc khó khăn.',
    advanced:
      'Luôn đồng cung với Phượng Các; phối hợp Thiên Giải – Địa Giải để giảm nhẹ tác động của sát tinh tại cung đóng, dù không xóa bỏ hoàn toàn cấu trúc gốc.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Tam Thai',
    slug: 'tam-thai',
    aliases: [],
    category: 'cat_tinh',
    element: 'moc',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Điềm tĩnh, phong thái rõ ràng và thích ổn định',
    beginner:
      'Tam Thai đi cùng Bát Tọa, biểu hiện phong cách chững chạc, chỉn chu và thích làm việc có trình tự.',
    advanced:
      'An từ Tả Phù theo ngày sinh âm lịch; thường phối hợp Bát Tọa để tăng tính vững chãi cho Tử Vi, Thiên Phủ, Thái Dương hoặc cung Quan Lộc.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Bát Tọa',
    slug: 'bat-toa',
    aliases: ['tọa'],
    category: 'cat_tinh',
    element: 'thuy',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Bệ vệ, kiên nhẫn và biết giữ vị trí',
    beginner:
      'Bát Tọa đại diện cho sự điềm đạm, tự trọng và khuynh hướng tìm kiếm sự bền vững trong công việc lẫn chỗ ở.',
    advanced:
      'An từ Hữu Bật theo ngày sinh ngược chiều Tam Thai; cặp Thai – Tọa khi giáp hoặc hội chiếu giúp bổ trợ thể diện và tinh thần ổn định.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Ân Quang',
    slug: 'an-quang',
    aliases: ['quang'],
    category: 'cat_tinh',
    element: 'moc',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Ân nghĩa, thiện cảm và hay được giúp đỡ',
    beginner:
      'Ân Quang đi đôi với Thiên Quý, tượng trưng cho lòng biết ơn, sự tín nhiệm và tinh thần tương trợ giữa người với người.',
    advanced:
      'An từ Văn Xương theo ngày sinh âm lịch; bộ Quang – Quý tăng chiều sâu nhân hậu và hỗ trợ hóa giải hiểu lầm trong các cung Phụ, Phu, Nô, Mệnh.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Quý',
    slug: 'thien-quy',
    aliases: ['quý'],
    category: 'cat_tinh',
    element: 'tho',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Trọng nghĩa, nâng đỡ tinh thần và uy tín',
    beginner:
      'Thiên Quý đại diện cho sự tử tế, được bề trên hoặc cộng đồng tin yêu và tinh thần có trước có sau.',
    advanced:
      'An từ Văn Khúc theo ngày sinh âm lịch; phối hợp Ân Quang để bổ trợ các chính tinh nhân văn (Thiên Đồng, Thiên Lương, Thái Âm) và cân bằng tính cứng của Vũ Khúc/Thất Sát.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Quốc Ấn',
    slug: 'quoc-an',
    aliases: ['ấn'],
    category: 'cat_tinh',
    element: 'tho',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Trách nhiệm, dấu ấn pháp lý và vai trò quản lý',
    beginner:
      'Quốc Ấn gợi sự tin cậy, khả năng chịu trách nhiệm và thuận lợi khi làm việc liên quan đến quy trình, tổ chức.',
    advanced:
      'An tại (Lộc Tồn + 8) mod 12; hợp thành bộ Binh – Hình – Tướng – Ấn khi hội chiếu với Tướng Quân/Phục Binh/Thiên Hình. Cần tránh Tuần/Triệt nếu xét về quyền ký kết.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Đường Phù',
    slug: 'duong-phu',
    aliases: [],
    category: 'cat_tinh',
    element: 'moc',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Chỉn chu, giấy tờ, môi trường sinh hoạt tươm tất',
    beginner:
      'Đường Phù hỗ trợ phong thái lịch sự, làm việc ngay ngắn và quan tâm tới không gian sống sạch đẹp.',
    advanced:
      'An tại (Lộc Tồn - 7) mod 12; thường phối hợp Quốc Ấn, Điền Trạch hoặc Tấu Thư khi đọc về hồ sơ, bằng cấp và sự ổn định nơi cư trú.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Giải',
    slug: 'thien-giai',
    aliases: [],
    category: 'cat_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Cứu giải, xoa dịu căng thẳng và tìm hướng xử lý',
    beginner:
      'Thiên Giải biểu trưng cho khả năng gỡ rối, gặp sự hỗ trợ tinh thần khi đối mặt áp lực.',
    advanced:
      'An theo tháng sinh âm lịch; phối hợp Địa Giải – Giải Thần để làm giảm độ gắt của hung tinh, đặc biệt hữu ích khi xét cung Tật Ách và Phúc Đức.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Địa Giải',
    slug: 'dia-giai',
    aliases: [],
    category: 'cat_tinh',
    element: 'tho',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'An định, hóa giải thực tế và giữ bình tĩnh',
    beginner:
      'Địa Giải đi cặp với Thiên Giải, gợi ý sự ổn định trở lại sau biến động và cách xử lý vấn đề từ gốc.',
    advanced:
      'An theo tháng sinh âm lịch; khi đóng ở Tật Ách/Mệnh/Phúc Đức giúp tăng sức bền phục hồi và tiết giảm rủi ro do nóng vội.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thai Phụ',
    slug: 'thai-phu',
    aliases: [],
    category: 'cat_tinh',
    element: 'kim',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Danh dự, bằng cấp và sự ghi nhận',
    beginner:
      'Thai Phụ tượng trưng cho nỗ lực học hỏi được ghi nhận, thích hợp với việc thi cử và phát triển chuyên môn.',
    advanced:
      'An theo giờ sinh âm lịch (phụ trợ Văn Khúc); đi đôi với Phong Cáo, tăng điểm sáng khi hội Xương – Khúc – Hóa Khoa ở Mệnh/Quan.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Phong Cáo',
    slug: 'phong-cao',
    aliases: [],
    category: 'cat_tinh',
    element: 'tho',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Khen thưởng, tín nhiệm và chứng nhận năng lực',
    beginner:
      'Phong Cáo đi cùng Thai Phụ, đại diện cho thành quả rõ ràng về học vấn, danh hiệu hoặc uy tín nghề nghiệp.',
    advanced:
      'An theo giờ sinh âm lịch (phụ trợ Văn Xương); thường dùng kết hợp Hóa Khoa, Khôi Việt và Quốc Ấn khi xem học vị hoặc đề bạt.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Tài',
    slug: 'thien-tai',
    aliases: [],
    category: 'cat_tinh',
    element: 'tho',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Tư chất nhạy bén, tự học và ứng biến theo hoàn cảnh',
    beginner:
      'Thiên Tài gợi ý khả năng tiếp thu nhanh, sáng kiến thực tế và ý thức rèn luyện năng lực riêng.',
    advanced:
      'Khởi tại cung Mệnh đếm thuận đến chi năm sinh. Đóng chung cung Mệnh/Thân với chính tinh miếu vượng giúp bổ sung tính linh hoạt và sáng tạo.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Thọ',
    slug: 'thien-tho',
    aliases: [],
    category: 'cat_tinh',
    element: 'tho',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Điềm đạm, bền bỉ và giữ gìn lâu dài',
    beginner:
      'Thiên Thọ đại diện cho sự kiên nhẫn, nhịp sống chừng mực và thái độ suy nghĩ chín chắn.',
    advanced:
      'Khởi tại cung Thân đếm thuận đến chi năm sinh. Hỗ trợ độ bền tinh thần, đặc biệt khi đi cùng Thiên Lương, Thiên Đồng hoặc ở cung Phúc Đức/Tật Ách.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Mã',
    slug: 'thien-ma',
    aliases: ['mã'],
    category: 'cat_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Dịch chuyển, năng động, thay đổi môi trường',
    beginner:
      'Thiên Mã tượng trưng cho sự vận động, đi lại, năng lượng làm việc xông xáo và cơ hội ở phương xa.',
    advanced:
      'An tại Tứ Sinh (Dần/Thân/Tỵ/Hợi) theo tam hợp chi năm. Đặc biệt ưa gặp Lộc Tồn/Hóa Lộc (Lộc Mã giao trì); kỵ Tuần/Triệt/Đà La (Mã ngộ Triệt hoặc chiết túc mã) nhắc chú ý kế hoạch di chuyển.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Quan',
    slug: 'thien-quan',
    aliases: ['quan quý nhân'],
    category: 'cat_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Khuynh hướng thiện lương, đạo đức và tự trọng',
    beginner:
      'Thiên Quan biểu trưng cho sự ngay thẳng, tinh thần hướng thiện và thái độ cư xử đáng tin cậy.',
    advanced:
      'An theo Thiên Can năm sinh; đi cặp với Thiên Phúc tạo bộ Quan – Phúc quý nhân, hỗ trợ hóa giải nhẹ trong Mệnh/Phúc/Quan và Tật Ách.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Phúc',
    slug: 'thien-phuc',
    aliases: ['phúc quý nhân'],
    category: 'cat_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'May mắn tinh thần, lòng nhân ái và được che chở',
    beginner:
      'Thiên Phúc gợi ý tấm lòng rộng rãi, hay gặp sự giúp đỡ tự nhiên khi sống chân thành.',
    advanced:
      'An theo Thiên Can năm sinh, phối hợp Thiên Quan. Không thay thế được chính tinh nhưng giúp làm mềm cục diện khi hội tụ cùng sao cát ở Phúc Đức/Tật Ách.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Trù',
    slug: 'thien-tru',
    aliases: [],
    category: 'cat_tinh',
    element: 'tho',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Ẩm thực, sự đủ đầy đời sống và khả năng chăm sóc',
    beginner:
      'Thiên Trù gắn với niềm vui ăn uống, sự khéo léo trong sinh hoạt thường ngày và tinh thần đãi khách.',
    advanced:
      'An theo Thiên Can năm sinh. Lưu ý tồn tại dị bản giữa các lần in Tử Vi Đẩu Số Tân Biên và một số phần mềm; AstroTuVi giữ mặc định bảng tuvi-neo và ghi nhận đầy đủ trong bộ quy tắc.',
    ruleId: 'stars.luu_ha_thien_tru_variants',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Y',
    slug: 'thien-y',
    aliases: [],
    category: 'cat_tinh',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Chăm sóc sức khỏe, y dược và sự sạch sẽ chỉn chu',
    beginner:
      'Thiên Y đại diện cho ý thức giữ gìn sức khỏe, tính ngăn nắp và khả năng chăm sóc bản thân cũng như người khác.',
    advanced:
      'An theo tháng sinh âm lịch, luôn đồng cung với Thiên Riêu. Khi gặp Thiên Lương/Hóa Khoa thuận với lĩnh vực y tế, dưỡng sinh; không mang tính khẳng định bệnh lý.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Hoa Cái',
    slug: 'hoa-cai',
    aliases: ['cái'],
    category: 'cat_tinh',
    element: 'kim',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Chỉnh tề, thẩm mỹ cao, thích tĩnh lặng và tự tôn',
    beginner:
      'Hoa Cái gợi nét thanh lịch, gu riêng, yêu sự đẹp đẽ và thỉnh thoảng thích không gian yên tĩnh để suy ngẫm.',
    advanced:
      'An tại Tứ Mộ theo tam hợp chi năm; là một trong Tứ Linh (Long – Phượng – Hổ – Cái). Đóng cùng Cô Thần/Quả Tú/Thiên Không tăng nét nội tâm sâu lắng.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Văn Tinh',
    slug: 'van-tinh',
    aliases: ['lưu niên văn tinh', 'ln văn tinh'],
    category: 'cat_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Sáng dạ, ham học và nhạy bén với tri thức',
    beginner:
      'Văn Tinh (Lưu Niên Văn Tinh) hỗ trợ trí tuệ minh mẫn, yêu thích học hỏi và khả năng diễn đạt ý tưởng rõ ràng.',
    advanced:
      'An tại (Lộc Tồn + 3) mod 12 theo Thiên Can năm sinh. Bản v2.1.0 đã sửa lỗi tuvi-neo đặt tuổi Nhâm tại Dậu thành đúng vị trí Dần (đối chiếu Thái Thứ Lang, Cụ Thiên Lương, lasotuvi và iztro).',
    ruleId: 'stars.ln_van_tinh_bugfix',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Đẩu Quân',
    slug: 'dau-quan',
    aliases: [],
    category: 'cat_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Tỉ mỉ, giữ quy củ và chú trọng quản lý',
    beginner:
      'Đẩu Quân biểu trưng cho tính nghiêm túc, tiết kiệm, gọn gàng và xu hướng kiểm soát kỹ chi tiết.',
    advanced:
      'An từ Thái Tuế theo tháng và giờ sinh; hay dùng để xem nhịp lưu nguyệt/tính chặt chẽ ở cung Tài/Điền. Đi quá sát sao cô khắc có thể làm tính cách thêm khép kín.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },

  // ==================== HUNG TINH / PHỤ TINH CẦN LƯU Ý (34 trong BAD trừ Hóa Kỵ = 33) ====================
  {
    name: 'Kình Dương',
    slug: 'kinh-duong',
    aliases: ['kình'],
    category: 'hung_tinh',
    element: 'kim',
    yinYang: 'Dương',
    group: 'Vòng Lộc Tồn',
    nature: 'Cứng cỏi, bộc trực, xung lực mạnh nhưng dễ va chạm',
    beginner:
      'Kình Dương thuộc Lục Sát, nhắc đến năng lượng quyết liệt, thẳng tính và sức đẩy mạnh. Nếu biết tiết chế sẽ thành ý chí bền bỉ.',
    advanced:
      'Dương Kim, luôn đứng trước Lộc Tồn 1 cung; đắc địa tại Tứ Mộ. Kỵ Hãm ở Tứ Bại/Tý Ngọ (trừ vài cách Kình dương cư Ngọ gặp chế hóa); khi Giáp Mệnh với Đà La cần tăng nội lực kiểm soát nóng nảy.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Đà La',
    slug: 'da-la',
    aliases: ['đà'],
    category: 'hung_tinh',
    element: 'kim',
    yinYang: 'Âm',
    group: 'Vòng Lộc Tồn',
    nature: 'Chậm chắc, dè dặt, dễ dây dưa nhưng bền bỉ',
    beginner:
      'Đà La thuộc Lục Sát, thể hiện tính kiên trì nhưng đôi khi kéo dài do dự hoặc khó buông bỏ chuyện cũ.',
    advanced:
      'Âm Kim, luôn đứng sau Lộc Tồn 1 cung; chỉ Đắc địa (Đ) tại Tứ Mộ (Sửu, Thìn, Mùi, Tuất), các cung còn lại Hãm (H). Bản v2.1.0 đã sửa lỗi độ sáng tại Tỵ (tuổi Đinh, Kỷ) từ Đ thành H.',
    ruleId: 'stars.da_la_brightness_bugfix',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Địa Không',
    slug: 'dia-khong',
    aliases: ['không'],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Đột phá, biến động nhanh và tư duy khác lối mòn',
    beginner:
      'Địa Không thuộc Lục Sát, gợi nhắc những thay đổi bất ngờ và tính linh hoạt khác biệt. Cần giữ nền tảng an toàn khi quyết định lớn.',
    advanced:
      'An theo giờ sinh âm lịch, luôn đối chiếu Địa Kiếp. Đắc địa ở Tỵ/Hợi/Dần/Thân; đi với Thiên Phủ/Lộc Tồn dễ gây hao tán nhưng gặp Mệnh Vô Chính Diệu (đắc không) có thể gợi sự sáng tạo đột biến.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Địa Kiếp',
    slug: 'dia-kiep',
    aliases: ['kiếp'],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Quyết liệt, biến động mạnh và sẵn sàng thử thách',
    beginner:
      'Địa Kiếp đi cặp với Địa Không trong Lục Sát, phản ánh xu hướng hành động nhanh, dễ gặp tình huống ngoài dự kiến.',
    advanced:
      'An theo giờ sinh thuận chiều từ Hợi; đắc ở Dần/Thân/Tỵ/Hợi. Phối hợp Địa Không (Không Kiếp) đòi hỏi quản trị rủi ro kỹ càng, tránh kết luận cực đoan hay hù dọa.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Hỏa Tinh',
    slug: 'hoa-tinh',
    aliases: ['hỏa'],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Nhiệt huyết bùng phát, nhanh nhẹn nhưng dễ nóng vội',
    beginner:
      'Hỏa Tinh thuộc Lục Sát, mang năng lượng bộc phát, thích tốc độ và phản ứng nhanh trước tình huống mới.',
    advanced:
      'An theo tam hợp chi năm, giờ sinh và Âm Dương Nam Nữ (chuẩn Nam phái). Đắc địa tại Dần/Mão/Tỵ/Ngọ; gặp Tham Lang tạo Tham Hỏa nhưng cần cát tinh và kỷ luật giữ sự bền vững.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Linh Tinh',
    slug: 'linh-tinh',
    aliases: ['linh'],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Sâu sắc, phản ứng nhanh nhưng dễ dồn nén cảm xúc',
    beginner:
      'Linh Tinh đi cặp với Hỏa Tinh trong Lục Sát, cho thấy nội lực mạnh mẽ song dễ căng thẳng nếu ôm đồm nhiều việc.',
    advanced:
      'An theo tam hợp chi năm, giờ sinh và Âm Dương Nam Nữ; đắc tại Dần/Mão/Tỵ/Ngọ. Phối hợp Tham Lang hay Vũ Khúc tăng năng lực bứt phá, nhưng kỵ tích tụ áp lực kéo dài tại Tật Ách/Phúc Đức.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thái Tuế',
    slug: 'thai-tue',
    aliases: ['tuế'],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Vòng Thái Tuế',
    nature: 'Lý lẽ, chính kiến mạnh và trọng nguyên tắc',
    beginner:
      'Thái Tuế đứng đầu vòng Thái Tuế, phản ánh cái tôi rõ nét, sự thẳng thắn và tinh thần bảo vệ lẽ phải theo góc nhìn của mình.',
    advanced:
      'An tại cung trùng địa chi năm sinh, làm gốc của bộ Tuế – Hổ – Phù. Khi có cát tinh đồng cung tạo phong thái chững chạc, thuyết phục; gặp Kỵ/Hình cần học lắng nghe đa chiều.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Tang Môn',
    slug: 'tang-mon',
    aliases: ['tang'],
    category: 'hung_tinh',
    element: 'moc',
    yinYang: 'Âm',
    group: 'Vòng Thái Tuế',
    nature: 'Ưu tư, nhạy cảm và giàu tinh thần trách nhiệm',
    beginner:
      'Tang Môn cho thấy sự lo xa, hay suy nghĩ nhiều về gia đình và trách nhiệm xung quanh.',
    advanced:
      'Sao thứ 3 vòng Thái Tuế, thuộc tam hợp Tang – Tuế – Điếu. Luôn đối cung Bạch Hổ; khi phối hợp Thiên Mã/Thiên Khốc/Thiên Hư dễ có nhiều trăn trở hoặc dịch chuyển vì hoàn cảnh.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Quan Phù',
    slug: 'quan-phu',
    aliases: [],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Vòng Thái Tuế',
    nature: 'Lý luận, nguyên tắc pháp quy và tinh thần tranh biện',
    beginner:
      'Quan Phù (vòng Thái Tuế) liên quan tới lý lẽ, quy tắc và việc dễ vướng tranh luận nếu giao tiếp thiếu mềm dẻo.',
    advanced:
      'Sao thứ 5 vòng Thái Tuế, thuộc tam hợp Tuế – Hổ – Phù (khác với Quan Phủ thuộc vòng Lộc Tồn). Hợp ngành pháp lý, kiểm tra khi đi với Thiên Hình/Khoa nhưng tránh thái độ hơn thua.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Tử Phù',
    slug: 'tu-phu',
    aliases: [],
    category: 'hung_tinh',
    element: 'kim',
    yinYang: 'Âm',
    group: 'Vòng Thái Tuế',
    nature: 'Trầm tĩnh, dè chừng và dễ cảm thấy cô đơn',
    beginner:
      'Tử Phù gợi tâm lý thận trọng, ít chia sẻ chuyện riêng tư và đôi lúc dễ hụt hẫng trước kỳ vọng.',
    advanced:
      'Sao thứ 6 vòng Thái Tuế, luôn đi cùng Nguyệt Đức nên phần nào được điều hòa theo hướng nhân hậu.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Tuế Phá',
    slug: 'tue-pha',
    aliases: [],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Vòng Thái Tuế',
    nature: 'Phản biện, cá tính mạnh và không ngại khác biệt',
    beginner:
      'Tuế Phá nằm đối diện Thái Tuế, thể hiện tinh thần phản kháng lối mòn và sự bộc trực trong lời nói.',
    advanced:
      'Sao thứ 7 vòng Thái Tuế, thuộc tam hợp Tang – Tuế – Điếu. Thường đồng cung Thiên Hư (Phá Hư); nên rèn cách góp ý khéo léo để tránh đối đầu trực diện.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Bạch Hổ',
    slug: 'bach-ho',
    aliases: ['hổ'],
    category: 'hung_tinh',
    element: 'kim',
    yinYang: 'Dương',
    group: 'Vòng Thái Tuế',
    nature: 'Mạnh mẽ, kiên định, chịu áp lực và giàu ý chí',
    beginner:
      'Bạch Hổ gợi nét cứng cỏi, nghiêm túc và năng lực tập trung cao khi gặp khó khăn.',
    advanced:
      'Sao thứ 9 vòng Thái Tuế (chi năm + 8), đối cung Tang Môn, thuộc tam hợp Tuế – Hổ – Phù và Tứ Linh. Đi cùng Phi Liêm (Hổ Phi) hoặc Tấu Thư giúp tăng khẩu khí và khả năng diễn thuyết.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Điếu Khách',
    slug: 'dieu-khach',
    aliases: [],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Vòng Thái Tuế',
    nature: 'Giao tiếp sôi nổi, cảm xúc lên xuống và lo nghĩ ngoại cảnh',
    beginner:
      'Điếu Khách cho thấy tính hay bộc lộ cảm xúc, thích trò chuyện nhưng cần chú ý lời nói khi nóng vội.',
    advanced:
      'Sao thứ 11 vòng Thái Tuế, thuộc tam hợp Tang – Tuế – Điếu. Khi hội Thiên Mã và Khốc/Hư gợi sự bôn ba hoặc quan tâm nhiều đến tin tức bên ngoài.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Tiểu Hao',
    slug: 'tieu-hao',
    aliases: [],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Âm',
    group: 'Vòng Lộc Tồn',
    nature: 'Chi tiêu linh hoạt, hay thay đổi kế hoạch nhỏ',
    beginner:
      'Tiểu Hao gắn với các khoản chi nhỏ, thói quen hào phóng hoặc thay đổi linh hoạt trong sinh hoạt.',
    advanced:
      'Sao thứ 4 vòng Bác Sĩ, luôn đối cung Đại Hao (Song Hao). Tọa Mão/Dậu (chúng thủy triều đông) có thể mang sắc thái lưu thông tiền bạc tốt hơn khi hội cát tinh.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Đại Hao',
    slug: 'dai-hao',
    aliases: [],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Vòng Lộc Tồn',
    nature: 'Lưu chuyển nguồn lực lớn, thích đổi mới mạnh',
    beginner:
      'Đại Hao gợi xu hướng chi tiêu phóng khoáng hoặc dịch chuyển công việc, chỗ ở khi đã chán cũ.',
    advanced:
      'Sao thứ 10 vòng Bác Sĩ, đối cung Tiểu Hao. Ở Mão/Dậu kết hợp chính tinh hợp cách có thể hiểu là luân chuyển vốn lớn; gặp Không/Kiếp nhắc lập kế hoạch ngân sách chặt chẽ.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Phi Liêm',
    slug: 'phi-liem',
    aliases: [],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Vòng Lộc Tồn',
    nature: 'Nhanh nhạy, thẳng thắn, ưa tốc độ và gọn gàng',
    beginner:
      'Phi Liêm biểu trưng cho tác phong nhanh nhẹn, phản ứng mau và đôi khi hơi vội vàng.',
    advanced:
      'Sao thứ 8 vòng Bác Sĩ. Đi cùng Bạch Hổ (Hổ Phi) tăng sức diễn đạt mạnh mẽ; gặp hung tinh nhắc cẩn trọng va chạm nhẹ hoặc quyết định quá gấp.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Bệnh Phù',
    slug: 'benh-phu',
    aliases: [],
    category: 'hung_tinh',
    element: 'tho',
    yinYang: 'Âm',
    group: 'Vòng Lộc Tồn',
    nature: 'Dễ mệt mỏi, nhạy cảm với áp lực và nhịp sinh hoạt',
    beginner:
      'Bệnh Phù nhắc nhở chú ý nghỉ ngơi, ăn uống điều độ và tránh làm việc quá sức kéo dài.',
    advanced:
      'Sao thứ 11 vòng Bác Sĩ. Ở Tật Ách hoặc Mệnh cần xem kèm sao giải (Thiên Y, Thiên Giải, Địa Giải) để ưu tiên thói quen phòng ngừa, không suy diễn bệnh tật cụ thể.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Phục Binh',
    slug: 'phuc-binh',
    aliases: [],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Âm',
    group: 'Vòng Lộc Tồn',
    nature: 'Cẩn mật, tính trước đường lui và nhạy cảm tin đồn',
    beginner:
      'Phục Binh khuyên nên giao tiếp minh bạch, tránh cả tin và luôn chuẩn bị phương án dự phòng.',
    advanced:
      'Sao thứ 5 vòng Bác Sĩ, thường đi cùng Tướng Quân (Binh – Tướng). Phối hợp Thái Tuế/Hóa Kỵ/Thiên Hình nhắc rà soát kỹ cam kết và ranh giới hợp tác.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Quan Phủ',
    slug: 'quan-phu-bac-si',
    aliases: ['sao quan phủ'],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Vòng Lộc Tồn',
    nature: 'Chặt chẽ giấy tờ, nguyên tắc và tranh tụng',
    beginner:
      'Quan Phủ (vòng Lộc Tồn) nhắc lưu tâm thủ tục hành chính, hợp đồng và sự rõ ràng về trách nhiệm.',
    advanced:
      'Sao thứ 12 vòng Bác Sĩ (khác với Quan Phù vòng Thái Tuế). Đóng ở Quan/Nô/Điền khi hội Hình/Kỵ nhắc kiểm tra chứng từ pháp lý cẩn thận trước khi ký kết.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Khốc',
    slug: 'thien-khoc',
    aliases: ['khốc'],
    category: 'hung_tinh',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Giàu cảm xúc, sâu sắc, dễ lo xa',
    beginner:
      'Thiên Khốc đi cặp với Thiên Hư, gợi chiều sâu tình cảm và xu hướng nhạy cảm trước biến động xung quanh.',
    advanced:
      'An tại (6 - chi năm) mod 12; đắc địa ở Tý/Ngọ/Mão/Dậu/Dần/Thân tùy cách. Phối hợp Khốc – Hư ở Tý/Ngọ thường có khả năng diễn thuyết lay động và sức bền sau giai đoạn đầu khó khăn.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Hư',
    slug: 'thien-hu',
    aliases: ['hư'],
    category: 'hung_tinh',
    element: 'thuy',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Nhạy bén tinh thần, dễ hụt hẫng nhưng giàu tự vấn',
    beginner:
      'Thiên Hư nhắc giữ tinh thần thực tế, tránh kỳ vọng quá cao rồi tự buồn khi kết quả đến chậm.',
    advanced:
      'An tại (6 + chi năm) mod 12; luôn kết hợp Thiên Khốc và hay đi với Tuế Phá. Cần xét thêm sao giải và chính tinh để đánh giá mức độ ảnh hưởng.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Hình',
    slug: 'thien-hinh',
    aliases: ['hình'],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Kỷ luật, nguyên tắc, sắc bén và thẳng thắn',
    beginner:
      'Thiên Hình tượng trưng cho sự nghiêm khắc, tôn trọng luật lệ và tinh thần tự rèn kỷ luật cao.',
    advanced:
      'An theo tháng sinh âm lịch; đắc địa ở Dần/Thân/Mão/Dậu. Hợp nghề luật, kiểm toán, phẫu thuật hoặc kỹ thuật chính xác khi có cát tinh chế hóa; hội Hóa Kỵ/Không Kiếp nhắc thận trọng xung đột.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Riêu',
    slug: 'thien-rieu',
    aliases: ['riêu'],
    category: 'hung_tinh',
    element: 'thuy',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Cảm tính, sáng tạo nghệ thuật và sức hút khó đoán',
    beginner:
      'Thiên Riêu gợi sự mềm mại, giàu trí tưởng tượng và đời sống cảm xúc phong phú; cần giữ tỉnh táo trước cám dỗ.',
    advanced:
      'Luôn đồng cung Thiên Y (Riêu – Y), an theo tháng sinh âm lịch. Gặp Đào/Hồng/Hóa Kỵ dễ dẫn tới hiểu lầm tình cảm; gặp Xương/Khúc/Khoa lại tăng tài năng nghệ thuật và nghiên cứu tâm lý.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Không',
    slug: 'thien-khong',
    aliases: [],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Tư duy phản tỉnh, tinh thần buông bỏ và đổi hướng bất ngờ',
    beginner:
      'Thiên Không gợi nhắc sự thông minh sắc sảo đi kèm cảm giác không muốn bị ràng buộc bởi khuôn mẫu cũ.',
    advanced:
      'Luôn đứng trước Thái Tuế 1 cung (khác với Tuần Không). Gặp Đào Hoa/Sát tinh (bộ Đào – Không – Sát) đòi hỏi tiết chế kỳ vọng ngắn hạn; nhưng lại thuận cho tu dưỡng, nghiên cứu triết học hoặc sáng tạo độc lập.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Cô Thần',
    slug: 'co-than',
    aliases: ['cô'],
    category: 'hung_tinh',
    element: 'tho',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Độc lập, kín đáo và thích tự mình giải quyết',
    beginner:
      'Cô Thần gợi nhu cầu không gian riêng tư, tự chủ cao và ít khi dựa dẫm vào người khác.',
    advanced:
      'An theo tam hợp phương vị chi năm, đi cặp Quả Tú. Ở Phu Thê/Mệnh dễ tạo cảm giác khó chia sẻ; ở Điền Trạch/Tài Bạch đôi khi giúp giữ tài sản chặt chẽ và thận trọng.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Quả Tú',
    slug: 'qua-tu',
    aliases: ['quả'],
    category: 'hung_tinh',
    element: 'tho',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Trầm lắng, tiết chế cảm xúc và trọng sự tự lập',
    beginner:
      'Quả Tú đi cùng Cô Thần, biểu hiện tính cách cẩn trọng trong việc mở lòng và thích sự yên tĩnh.',
    advanced:
      'An theo tam hợp phương vị chi năm; thường được xem cùng Cô Thần ở trục Mệnh – Phu – Phúc – Điền. Gặp Đào Hồng cần cân bằng giữa nhu cầu gắn kết và khoảng trời riêng.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Phá Toái',
    slug: 'pha-toai',
    aliases: [],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Dễ phát sinh gián đoạn nhỏ, cần giữ kiên nhẫn',
    beginner:
      'Phá Toái nhắc nhở lưu tâm chi tiết để tránh sơ suất nhỏ gây mất thời gian sửa lại.',
    advanced:
      'An tại Tỵ/Dậu/Sửu tùy chi năm sinh; tác động nhẹ hơn các sát tinh lớn nhưng dễ làm tăng nét bướng bỉnh hoặc cản trở giao tiếp khi gặp Hóa Kỵ/Thiên Khốc.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Kiếp Sát',
    slug: 'kiep-sat',
    aliases: [],
    category: 'hung_tinh',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Sắc bén, dứt khoát và nhạy trước rủi ro bất ngờ',
    beginner:
      'Kiếp Sát thể hiện phản xạ nhanh, tính quyết liệt và nhắc nên giữ an toàn khi hành động gấp.',
    advanced:
      'An tại Tứ Sinh theo tam hợp chi năm (luôn trước Tuyệt/tùy cục). Không mạnh bằng Địa Kiếp nhưng khi hội Kình – Đà – Hình – Hỏa nhắc phòng ngừa vội vàng.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Lưu Hà',
    slug: 'luu-ha',
    aliases: [],
    category: 'hung_tinh',
    element: 'thuy',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Lời nói sắc sảo, biến chuyển cảm xúc và lưu tâm đường nước',
    beginner:
      'Lưu Hà gắn với khả năng nói năng lưu loát nhưng cũng nhắc thận trọng khi đi lại hoặc diễn đạt cảm xúc.',
    advanced:
      'An theo Thiên Can năm sinh. Lưu ý tồn tại dị bản cho các can Đinh, Mậu, Canh, Tân giữa các bản in Tử Vi Đẩu Số Tân Biên; AstroTuVi giữ mặc định bảng tuvi-neo.',
    ruleId: 'stars.luu_ha_thien_tru_variants',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Thương',
    slug: 'thien-thuong',
    aliases: [],
    category: 'hung_tinh',
    element: 'tho',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Dễ nhạy cảm trong giao tiếp và chia sẻ với cộng sự',
    beginner:
      'Thiên Thương luôn đóng tại cung Nô Bộc, nhắc giữ sự thẳng thắn và ranh giới rõ ràng trong quan hệ bạn bè, đồng nghiệp.',
    advanced:
      'Vị trí cố định tại cung Nô Bộc, đi cặp Thiên Sứ (Tật Ách). Mang ý nghĩa nhắc nhở trong Đại Vận/Tiểu Hạn đi qua trục Nô – Tật cần chăm sóc cả quan hệ lẫn sức khỏe.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên Sứ',
    slug: 'thien-su',
    aliases: [],
    category: 'hung_tinh',
    element: 'thuy',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Nhắc nhở chăm sóc sức bền và kiểm soát căng thẳng',
    beginner:
      'Thiên Sứ luôn đóng tại cung Tật Ách, gợi ý thái độ chủ động lắng nghe cơ thể và nghỉ ngơi hợp lý.',
    advanced:
      'Vị trí cố định tại cung Tật Ách, đi đôi Thiên Thương. Không mang ý nghĩa định mệnh; dùng để lưu ý sự hội tụ của hung tinh khi hạn hành tới cung này.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thiên La',
    slug: 'thien-la',
    aliases: [],
    category: 'hung_tinh',
    element: 'tho',
    yinYang: 'Dương',
    group: 'Phụ Tinh',
    nature: 'Giới hạn khuôn khổ, thử thách cần kiên nhẫn tháo gỡ',
    beginner:
      'Thiên La luôn đóng cố định tại cung Thìn, gợi ý bài học kiên trì khi gặp bối cảnh còn ràng buộc.',
    advanced:
      'Cố định tại Thìn, đối cung Địa Võng (Tuất) tạo trục La – Võng. Chính tinh nhóm Sát Phá Tham hoặc Cự Nhật/Cơ Âm tại trục này cần có động lực rõ và cát tinh khai mở.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Địa Võng',
    slug: 'dia-vong',
    aliases: [],
    category: 'hung_tinh',
    element: 'tho',
    yinYang: 'Âm',
    group: 'Phụ Tinh',
    nature: 'Ràng buộc hoàn cảnh, đòi hỏi tính kỷ luật và bền bỉ',
    beginner:
      'Địa Võng luôn đóng cố định tại cung Tuất, nhắc giữ tâm bình tĩnh để từng bước vượt qua tình thế chậm tiến.',
    advanced:
      'Cố định tại Tuất, đối cung Thiên La (Thìn). Thường đọc kèm Tuần/Triệt, Hóa Quyền hoặc Lộc Mã để xem khả năng thoát khỏi thế vây hãm tinh thần.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },

  // ==================== 12 VÒNG TRÀNG SINH ====================
  {
    name: 'Tràng Sinh',
    slug: 'trang-sinh',
    aliases: ['trường sinh'],
    category: 'trang_sinh',
    element: null,
    yinYang: null,
    group: 'Vòng Tràng Sinh',
    nature: 'Khởi phát, sinh khí mới và đà tăng trưởng',
    beginner:
      'Tràng Sinh tượng trưng cho giai đoạn bắt đầu đầy năng lượng, dễ tiếp thu cái mới và phát triển bền vững.',
    advanced:
      'Khởi đầu vòng 12 Tràng Sinh an theo ngũ hành Cục (Thủy/Thổ tại Thân, Mộc tại Hợi, Kim tại Tỵ, Hỏa tại Dần tùy quy chuẩn tuvi-neo). Tăng sức sống cho chính tinh đồng cung.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Mộc Dục',
    slug: 'moc-duc',
    aliases: [],
    category: 'trang_sinh',
    element: null,
    yinYang: null,
    group: 'Vòng Tràng Sinh',
    nature: 'Đổi mới, nhạy cảm và hoàn thiện hình thức',
    beginner:
      'Mộc Dục ví như giai đoạn gột rửa, học hỏi qua thử nghiệm và trau dồi vẻ ngoài lẫn kỹ năng.',
    advanced:
      'Giai đoạn 2 vòng Tràng Sinh; thường tăng nét nhạy cảm tình cảm và dễ đổi hướng nếu đứng cùng sao Đào/Hồng/Riêu mà thiếu sao chủ định.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Quan Đới',
    slug: 'quan-doi',
    aliases: [],
    category: 'trang_sinh',
    element: null,
    yinYang: null,
    group: 'Vòng Tràng Sinh',
    nature: 'Trưởng thành, tự giác và nhận vai trò rõ ràng',
    beginner:
      'Quan Đới đánh dấu bước trưởng thành, sẵn sàng gánh vác công việc và xây dựng uy tín.',
    advanced:
      'Giai đoạn 3 vòng Tràng Sinh; hỗ trợ tốt cho cung Quan Lộc và Mệnh khi muốn phát triển năng lực quản lý, học vị.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Lâm Quan',
    slug: 'lam-quan',
    aliases: [],
    category: 'trang_sinh',
    element: null,
    yinYang: null,
    group: 'Vòng Tràng Sinh',
    nature: 'Vững vàng, chủ động và bước vào giai đoạn gặt hái',
    beginner:
      'Lâm Quan thể hiện sự chín chắn, tự tin làm chủ công việc và phát huy năng lực thực tế.',
    advanced:
      'Giai đoạn 4 vòng Tràng Sinh; đi cùng chính tinh miếu vượng giúp củng cố thế tự lập và tính ổn định sự nghiệp.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Đế Vượng',
    slug: 'de-vuong',
    aliases: [],
    category: 'trang_sinh',
    element: null,
    yinYang: null,
    group: 'Vòng Tràng Sinh',
    nature: 'Đỉnh cao sinh khí, tự chủ và sức bền lớn',
    beginner:
      'Đế Vượng là nấc sung mãn nhất trong vòng Tràng Sinh, tượng trưng cho ý chí mạnh mẽ và sự tự tin.',
    advanced:
      'Giai đoạn 5 vòng Tràng Sinh; nhắc thêm tính uyển chuyển vì khí cực thịnh dễ trở nên cố chấp nếu gặp sát tinh mà thiếu cát tinh điều hòa.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Suy',
    slug: 'suy',
    aliases: [],
    category: 'trang_sinh',
    element: null,
    yinYang: null,
    group: 'Vòng Tràng Sinh',
    nature: 'Chậm lại, thận trọng và nghiêng về chiều sâu',
    beginner:
      'Suy không mang nghĩa thất bại mà nhắc nhịp đi chậm rãi, ưu tiên quan sát và giữ sức.',
    advanced:
      'Giai đoạn 6 vòng Tràng Sinh; phù hợp cách tiếp cận phòng thủ, rà soát quy trình hoặc chuyển sang vai trò cố vấn khi đi với sao tĩnh.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Bệnh',
    slug: 'benh',
    aliases: [],
    category: 'trang_sinh',
    element: null,
    yinYang: null,
    group: 'Vòng Tràng Sinh',
    nature: 'Nhạy cảm, cần nghỉ ngơi và điều chỉnh cân bằng',
    beginner:
      'Bệnh gợi nhắc việc chú ý sức bền tinh thần – thể chất và biết tạm dừng đúng lúc.',
    advanced:
      'Giai đoạn 7 vòng Tràng Sinh; không dùng để kết luận bệnh tật mà chỉ kết hợp xem nhịp năng lượng cùng chính tinh và cung Tật Ách.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Tử',
    slug: 'tu-trang-sinh',
    aliases: ['chữ tử', 'tràng sinh tử'],
    category: 'trang_sinh',
    element: null,
    yinYang: null,
    group: 'Vòng Tràng Sinh',
    nature: 'Lắng đọng, kín đáo và tập trung nội tâm',
    beginner:
      'Tử trong vòng Tràng Sinh tượng trưng cho sự trầm tĩnh, suy nghĩ kỹ lưỡng trước khi thay đổi.',
    advanced:
      'Giai đoạn 8 vòng Tràng Sinh; dễ gợi sự ít nói hoặc thiên về nghiên cứu sâu, cần phân biệt rõ với chính tinh Tử Vi.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Mộ',
    slug: 'mo',
    aliases: [],
    category: 'trang_sinh',
    element: null,
    yinYang: null,
    group: 'Vòng Tràng Sinh',
    nature: 'Tích trữ, che chở và giữ kín nguồn lực',
    beginner:
      'Mộ mang hình ảnh chiếc kho, tượng trưng cho thói quen gìn giữ, tiết kiệm và tích lũy bền bỉ.',
    advanced:
      'Giai đoạn 9 vòng Tràng Sinh; đóng ở Điền Trạch hoặc Tài Bạch với sao tài tinh (Thiên Phủ, Vũ Khúc, Thái Âm) rất hợp cho bảo toàn tài sản.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Tuyệt',
    slug: 'tuyet',
    aliases: [],
    category: 'trang_sinh',
    element: null,
    yinYang: null,
    group: 'Vòng Tràng Sinh',
    nature: 'Khép lại chu kỳ cũ để mở ra hướng đi mới',
    beginner:
      'Tuyệt nhắc tới điểm chuyển giao, dứt khoát từ bỏ thói quen cũ để chuẩn bị khởi đầu khác.',
    advanced:
      'Giai đoạn 10 vòng Tràng Sinh; cổ thư chú ý tính chuyển hóa nhanh (tuyệt xứ phùng sinh) khi hội sao cát hoặc Thiên Mã.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thai',
    slug: 'thai-trang-sinh',
    aliases: ['chữ thai'],
    category: 'trang_sinh',
    element: null,
    yinYang: null,
    group: 'Vòng Tràng Sinh',
    nature: 'Ươm mầm ý tưởng mới, nhạy cảm và giàu tiềm năng',
    beginner:
      'Thai biểu trưng cho sự khởi đầu còn non trẻ, cần môi trường nuôi dưỡng và kiên nhẫn chăm sóc.',
    advanced:
      'Giai đoạn 11 vòng Tràng Sinh; đóng ở Tử Tức/Mệnh/Quan thường gợi ý ý tưởng mới đang hình thành, cần thực thi bài bản.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Dưỡng',
    slug: 'duong',
    aliases: [],
    category: 'trang_sinh',
    element: null,
    yinYang: null,
    group: 'Vòng Tràng Sinh',
    nature: 'Nuôi dưỡng, chăm sóc và tích lũy nội lực',
    beginner:
      'Dưỡng là giai đoạn chuẩn bị kín đáo, chăm lo nền tảng sức khỏe, tri thức và gia đình.',
    advanced:
      'Giai đoạn 12 vòng Tràng Sinh; hỗ trợ quá trình phục hồi và chuẩn bị lực trước khi bước lại vào cung Tràng Sinh.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },

  // ==================== KHÔNG VONG & ĐẶC BIỆT ====================
  {
    name: 'Tuần',
    slug: 'tuan',
    aliases: ['tuần không', 'tuần trung không vong'],
    category: 'void',
    element: null,
    yinYang: null,
    group: 'Không Vong',
    nature: 'Chậm lại, giảm dần lực tác động và rèn tính tự lực',
    beginner:
      'Tuần là khoảng trống làm giảm độ sắc của các sao đóng cùng cung, khiến mọi việc thường tiến triển từ tốn nhưng bền hơn về sau.',
    advanced:
      'Xác định theo tuần Giáp của Can Chi năm sinh (2 cung chi cuối không có thiên can). Tuần có xu hướng tiết giảm êm hơn Triệt, làm dịu bớt hung tinh và giúp Mệnh Vô Chính Diệu tụ khí theo thế "đắc không".',
    ruleId: 'stars.tuan_triet',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Triệt',
    slug: 'triet',
    aliases: ['triệt không', 'triệt lộ không vong'],
    category: 'void',
    element: null,
    yinYang: null,
    group: 'Không Vong',
    nature: 'Ngắt mạch, cản trở rõ ở giai đoạn đầu rồi mở dần',
    beginner:
      'Triệt tạo cảm giác vất vả hoặc phải rẽ hướng ở chặng đầu, đổi lại rèn được bản lĩnh độc lập và sức chịu đựng.',
    advanced:
      'An theo Thiên Can năm sinh (Giáp/Kỷ Thân Dậu, Ất/Canh Ngọ Mùi, Bính/Tân Thìn Tỵ, Đinh/Nhâm Dần Mão, Mậu/Quý Tý Sửu). Tác động mạnh hơn ở tiền vận, làm giảm lực cả cát tinh lẫn hung tinh; có thể hỗ trợ Vô Chính Diệu nếu đắc không.',
    ruleId: 'stars.tuan_triet',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Thân',
    slug: 'than-cu',
    aliases: ['cung thân', 'thân cư'],
    category: 'special',
    element: null,
    yinYang: null,
    group: 'Đặc Biệt',
    nature: 'Trọng tâm hành động và mối quan tâm lớn khi trưởng thành',
    beginner:
      'Thân là dấu mốc đóng chung vào một cung chức năng, cho biết lĩnh vực bạn thường dồn tâm huyết nhất từ giai đoạn trung niên.',
    advanced:
      'Luôn cư tại một trong sáu cung Mệnh, Phúc Đức, Quan Lộc, Thiên Di, Tài Bạch hoặc Phu Thê. Đọc kèm sao Chủ Thân, Tam phương tứ chính của cả Mệnh lẫn Thân và Đại Vận trung niên.',
    ruleId: 'menh_than_cuc.placement',
    source: PRIMARY_SOURCE,
  },
  {
    name: 'Vô Chính Diệu',
    slug: 'vo-chinh-dieu',
    aliases: ['vcd', 'vô chính diệu'],
    category: 'special',
    element: null,
    yinYang: null,
    group: 'Đặc Biệt',
    nature: 'Linh hoạt, thích ứng cao và chịu ảnh hưởng mạnh từ xung quanh',
    beginner:
      'Cung Vô Chính Diệu là cung không có chính tinh tọa thủ; khi đọc sẽ mượn chính tinh của cung đối diện để tham chiếu.',
    advanced:
      'Mượn chính tinh đối cung và ưu tiên xét Tuần/Triệt (đắc không), Tam không (Tuần – Triệt – Thiên Không/Địa Không), cát tinh phò tá và tương quan Bản Mệnh – Cục. Không nên mặc định là yếu hay xấu.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },

  // ==================== 11 SAO LƯU NIÊN ====================
  {
    name: 'L.Thái Tuế',
    slug: 'luu-thai-tue',
    aliases: ['Lưu Thái Tuế', 'L. Thái Tuế', 'luu thai tue'],
    category: 'annual',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Sao Lưu',
    nature: 'Trọng tâm năm xem, kích hoạt chủ đề cung đóng',
    beginner:
      'Lưu Thái Tuế luôn đóng tại cung trùng địa chi năm xem, đánh dấu nơi tập trung nhiều sự chú ý và biến chuyển trong năm.',
    advanced:
      'An tại branch(viewYearCanChi); khi trùng Đại Vận, Tiểu Hạn hoặc Mệnh tạo thế cộng hưởng năm xem cần quan sát kỹ toàn trục tam phương tứ chính.',
    ruleId: 'cycles.dai_van_tieu_han_luu_nien',
    source: ANNUAL_SOURCE,
  },
  {
    name: 'L.Tang Môn',
    slug: 'luu-tang-mon',
    aliases: ['Lưu Tang Môn', 'L. Tang Môn'],
    category: 'annual',
    element: 'moc',
    yinYang: 'Âm',
    group: 'Sao Lưu',
    nature: 'Nỗi lo tạm thời và trách nhiệm gia đình trong năm',
    beginner:
      'Lưu Tang Môn nhắc nhở những mối quan tâm hoặc việc lo toan dễ phát sinh ở cung nó đi qua trong năm xem.',
    advanced:
      'An tại (chi năm xem + 2) mod 12, luôn đối cung Lưu Bạch Hổ. Phối hợp Tang Môn gốc hoặc Khốc/Hư nhắc cân bằng tinh thần.',
    ruleId: 'cycles.dai_van_tieu_han_luu_nien',
    source: ANNUAL_SOURCE,
  },
  {
    name: 'L.Bạch Hổ',
    slug: 'luu-bach-ho',
    aliases: ['Lưu Bạch Hổ', 'L. Bạch Hổ'],
    category: 'annual',
    element: 'kim',
    yinYang: 'Dương',
    group: 'Sao Lưu',
    nature: 'Áp lực và quyết tâm hành động trong năm xem',
    beginner:
      'Lưu Bạch Hổ mang sắc thái căng thẳng nhẹ hoặc đòi hỏi sự tập trung, cẩn trọng an toàn trong năm.',
    advanced:
      'An tại (chi năm xem + 8) mod 12, đối cung Lưu Tang Môn (đã sửa lỗi chi + 6 từ bản duyệt ngày 26/12/2026).',
    ruleId: 'cycles.dai_van_tieu_han_luu_nien',
    source: ANNUAL_SOURCE,
  },
  {
    name: 'L.Thiên Khốc',
    slug: 'luu-thien-khoc',
    aliases: ['Lưu Thiên Khốc', 'L. Thiên Khốc'],
    category: 'annual',
    element: 'thuy',
    yinYang: 'Dương',
    group: 'Sao Lưu',
    nature: 'Cảm xúc nhạy bén và dễ trăn trở trong năm xem',
    beginner:
      'Lưu Thiên Khốc gợi nhắc nên chia sẻ tâm tư và giữ nhịp nghỉ ngơi điều độ trong năm.',
    advanced:
      'An tại (6 - chi năm xem) mod 12; đối chiếu với Thiên Khốc gốc và Lưu Thiên Hư để xem trục cảm xúc năm xem.',
    ruleId: 'cycles.dai_van_tieu_han_luu_nien',
    source: ANNUAL_SOURCE,
  },
  {
    name: 'L.Thiên Hư',
    slug: 'luu-thien-hu',
    aliases: ['Lưu Thiên Hư', 'L. Thiên Hư'],
    category: 'annual',
    element: 'thuy',
    yinYang: 'Âm',
    group: 'Sao Lưu',
    nature: 'Dễ dao động kỳ vọng, nhắc giữ thực tế trong năm',
    beginner:
      'Lưu Thiên Hư khuyên nên đánh giá kế hoạch kỹ lưỡng và tránh ôm đồm kỳ vọng quá mức.',
    advanced:
      'An tại (6 + chi năm xem) mod 12; cùng Lưu Thiên Khốc và Lưu Tang/Hổ phản ánh nhịp áp lực năm xem.',
    ruleId: 'cycles.dai_van_tieu_han_luu_nien',
    source: ANNUAL_SOURCE,
  },
  {
    name: 'L.Lộc Tồn',
    slug: 'luu-loc-ton',
    aliases: ['Lưu Lộc Tồn', 'L. Lộc Tồn'],
    category: 'annual',
    element: 'tho',
    yinYang: 'Dương',
    group: 'Sao Lưu',
    nature: 'Cơ hội tích lũy và nguồn lực năm xem',
    beginner:
      'Lưu Lộc Tồn cho biết lĩnh vực dễ có sự ổn định, cơ hội tài chính hoặc nguồn hỗ trợ mới trong năm.',
    advanced:
      'An theo Thiên Can năm xem; khi gặp Lộc Tồn gốc hoặc Hóa Lộc tạo thế Song Lộc, cần đồng thời chú ý cặp Lưu Kình – Lưu Đà giáp hai bên.',
    ruleId: 'cycles.dai_van_tieu_han_luu_nien',
    source: ANNUAL_SOURCE,
  },
  {
    name: 'L.Kình Dương',
    slug: 'luu-kinh-duong',
    aliases: ['Lưu Kình Dương', 'L. Kình Dương'],
    category: 'annual',
    element: 'kim',
    yinYang: 'Dương',
    group: 'Sao Lưu',
    nature: 'Va chạm nhỏ, sự thúc đẩy nhanh và cần kiềm chế nóng nảy',
    beginner:
      'Lưu Kình Dương nhắc nên giữ bình tĩnh, tránh quyết định vội vàng tại chủ đề của cung đóng trong năm.',
    advanced:
      'An tại (L.Lộc Tồn + 1) mod 12; nếu trùng Kình Dương gốc hay Thiên Hình/Hóa Kỵ càng cần chú trọng kỷ luật và an toàn.',
    ruleId: 'cycles.dai_van_tieu_han_luu_nien',
    source: ANNUAL_SOURCE,
  },
  {
    name: 'L.Đà La',
    slug: 'luu-da-la',
    aliases: ['Lưu Đà La', 'L. Đà La'],
    category: 'annual',
    element: 'kim',
    yinYang: 'Âm',
    group: 'Sao Lưu',
    nature: 'Tiến độ chậm lại, cần kiên nhẫn tháo gỡ trong năm',
    beginner:
      'Lưu Đà La gợi nhắc một số việc tại cung đóng cần thêm thời gian hoàn thiện và tránh nóng ruột.',
    advanced:
      'An tại (L.Lộc Tồn - 1) mod 12; phối hợp Đà La gốc hoặc Hóa Kỵ đòi hỏi lập kế hoạch dự phòng thời gian rõ ràng.',
    ruleId: 'cycles.dai_van_tieu_han_luu_nien',
    source: ANNUAL_SOURCE,
  },
  {
    name: 'L.Thiên Khôi',
    slug: 'luu-thien-khoi',
    aliases: ['Lưu Thiên Khôi', 'L. Thiên Khôi'],
    category: 'annual',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Sao Lưu',
    nature: 'Quý nhân và cơ hội nâng đỡ trong năm xem',
    beginner:
      'Lưu Thiên Khôi gợi tín hiệu hỗ trợ tích cực từ người đi trước, thầy cô hoặc cơ hội công việc trong năm.',
    advanced:
      'An theo Thiên Can năm xem (mặc định can Canh dùng Sửu, tùy chọn ngo_dan dùng Ngọ). Rất tốt khi kích hoạt cung Mệnh, Quan Lộc, Thiên Di hay Đại Vận.',
    ruleId: 'stars.khoi_viet_canh',
    source: ANNUAL_SOURCE,
  },
  {
    name: 'L.Thiên Việt',
    slug: 'luu-thien-viet',
    aliases: ['Lưu Thiên Việt', 'L. Thiên Việt'],
    category: 'annual',
    element: 'hoa',
    yinYang: 'Âm',
    group: 'Sao Lưu',
    nature: 'Trợ lực đúng lúc, thuận duyên học hỏi trong năm',
    beginner:
      'Lưu Thiên Việt đi đôi với Lưu Thiên Khôi, tăng thêm cơ hội gặp người hiểu biết và sẵn sàng dẫn dắt.',
    advanced:
      'An theo Thiên Can năm xem (mặc định can Canh dùng Mùi, tùy chọn ngo_dan dùng Dần).',
    ruleId: 'stars.khoi_viet_canh',
    source: ANNUAL_SOURCE,
  },
  {
    name: 'L.Thiên Mã',
    slug: 'luu-thien-ma',
    aliases: ['Lưu Thiên Mã', 'L. Thiên Mã'],
    category: 'annual',
    element: 'hoa',
    yinYang: 'Dương',
    group: 'Sao Lưu',
    nature: 'Dịch chuyển, đi xa và thay đổi nhịp sinh hoạt trong năm',
    beginner:
      'Lưu Thiên Mã báo hiệu năm có xu hướng năng động, dễ đi lại, đổi môi trường hoặc mở rộng phạm vi làm việc.',
    advanced:
      'An theo tam hợp chi năm xem tại Tứ Sinh (Dần/Thân/Tỵ/Hợi). Khi gặp Lưu Lộc Tồn hoặc Hóa Lộc tạo sức đẩy mạnh cho công việc và giao thương.',
    ruleId: 'cycles.dai_van_tieu_han_luu_nien',
    source: ANNUAL_SOURCE,
  },
];

// Bảo đảm tên chính thức luôn được ưu tiên hơn bí danh (ví dụ 'Tử', 'Thai' ở vòng Tràng Sinh).
const EXACT_INDEX = new Map<string, StarKnowledge>();
const LOOSE_INDEX = new Map<string, StarKnowledge>();
for (const entry of STAR_KNOWLEDGE) {
  const exact = foldExact(entry.name);
  if (exact && !EXACT_INDEX.has(exact)) EXACT_INDEX.set(exact, entry);
  const loose = foldLoose(entry.name);
  if (loose && !LOOSE_INDEX.has(loose)) LOOSE_INDEX.set(loose, entry);
}
for (const entry of STAR_KNOWLEDGE) {
  for (const rawKey of [entry.slug, slugify(entry.name), ...entry.aliases]) {
    const exact = foldExact(rawKey);
    if (exact && !EXACT_INDEX.has(exact)) EXACT_INDEX.set(exact, entry);
    const loose = foldLoose(rawKey);
    if (loose && !LOOSE_INDEX.has(loose)) LOOSE_INDEX.set(loose, entry);
  }
}

export function findStarKnowledge(nameOrAlias: string): StarKnowledge | null {
  const exact = foldExact(nameOrAlias);
  if (!exact) return null;
  return EXACT_INDEX.get(exact) ?? LOOSE_INDEX.get(foldLoose(nameOrAlias)) ?? null;
}
