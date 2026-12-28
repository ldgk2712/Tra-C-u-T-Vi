import { fullRelationsOf, natalStars, tamPhuongTuChinh } from '../analysis';
import { BRANCHES } from '../canChi';
import type { Chart, Palace } from '../types';
import type { KnowledgeLevel } from './stars';

export type PatternCategory =
  | 'chinh_tinh'
  | 'nhat_nguyet'
  | 'cat_cach'
  | 'tai_loc'
  | 'hoc_van'
  | 'vo_chinh_dieu'
  | 'luu_y';

export interface PatternDefinition {
  id: string;
  name: string;
  category: PatternCategory;
  beginner: string;
  advanced: string;
  ruleId: string;
  source: string;
}

export interface PatternEvidence {
  star: string;
  palace: string;
  branch: number;
  note?: string;
}

export interface DetectedPattern {
  id: string;
  name: string;
  category: PatternCategory;
  palace: string;
  branch: number;
  evidence: PatternEvidence[];
  conditionsMet: string[];
  modifiers: string[];
  meaning: string;
  ruleId: string;
  source: string;
}

const PRIMARY_SOURCE = 'Tử Vi Đẩu Số Tân Biên — Vân Đằng Thái Thứ Lang';

export const PATTERN_CATALOG: readonly PatternDefinition[] = [
  {
    id: 'tu-phu-vu-tuong',
    name: 'Tử Phủ Vũ Tướng',
    category: 'chinh_tinh',
    beginner:
      'Tổ hợp chính tinh thiên về sự ổn định, tổ chức, quản trị nguồn lực và xây dựng nền tảng lâu dài. Thường hợp môi trường bài bản, có quy trình rõ ràng.',
    advanced:
      'Tam hợp hội tụ các sao Tử Vi, Thiên Phủ, Vũ Khúc, Thiên Tướng; đề cao khả năng điều hành và tích lũy. Cần Tả/Hữu, Khoa/Quyền/Lộc phò tá và tránh Không/Kiếp/Tuần/Triệt làm suy giảm lực tụ.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'sat-pha-liem-tham',
    name: 'Sát Phá Liêm Tham',
    category: 'chinh_tinh',
    beginner:
      'Tổ hợp mang tính hành động mạnh, ưa đổi mới, sẵn sàng đương đầu thử thách và học qua trải nghiệm thực tế. Phù hợp vai trò tiên phong hoặc môi trường biến động.',
    advanced:
      'Bộ Thất Sát – Phá Quân – Tham Lang (thường kèm Liêm Trinh) đóng tam hợp; đề cao khí phách cải cách. Ưa miếu vượng và cát tinh (Lộc, Quyền, Khoa, Hỏa/Linh đúng vị trí) giúp chuyển xung lực thành thành tựu bền vững.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'co-nguyet-dong-luong',
    name: 'Cơ Nguyệt Đồng Lương',
    category: 'chinh_tinh',
    beginner:
      'Tổ hợp thiên về tư duy, tham mưu, chuyên môn, giáo dục và sự cân bằng đời sống. Thường phát triển ổn định trong vai trò nghiên cứu, cố vấn hoặc công chức.',
    advanced:
      'Tam hợp quy tụ Thiên Cơ, Thái Âm, Thiên Đồng, Thiên Lương. Ưa Xương/Khúc, Khôi/Việt, Hóa Khoa và vị trí miếu vượng; nếu sát tinh xâm phạm nhiều sẽ tăng tính lo nghĩ và dễ thay đổi công việc.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'cu-nhat',
    name: 'Cự Nhật',
    category: 'nhat_nguyet',
    beginner:
      'Sự kết hợp giữa Cự Môn (ngôn ngữ, phản biện) và Thái Dương (minh bạch, hướng ngoại), thuận lợi cho lĩnh vực truyền thông, giảng dạy, tư vấn hoặc đối ngoại.',
    advanced:
      'Đặc sắc nhất khi đồng cung hoặc hội chiếu ở trục Dần – Thân. Ánh sáng Thái Dương giúp giải tính ám của Cự Môn; cần tránh Hóa Kỵ che khuất cả hai sao và lưu ý vị trí sáng/tối theo cung.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'nhat-nguyet-tinh-minh',
    name: 'Nhật Nguyệt Tịnh Minh',
    category: 'nhat_nguyet',
    beginner:
      'Cả Thái Dương và Thái Âm đều ở vị trí sáng sủa trong tam phương tứ chính, gợi sự cân bằng giữa lý trí – cảm xúc, hướng ngoại – nội tâm.',
    advanced:
      'Thái Dương và Thái Âm cùng đạt độ sáng Miếu/Vượng khi hội chiếu về cung xét. Ưa gặp Tam Kỳ, Xương/Khúc, Khôi/Việt; cần kiểm tra Hóa Kỵ và Tuần/Triệt làm giảm độ sáng thực tế.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'nhat-chieu-loi-mon',
    name: 'Nhật Chiếu Lôi Môn',
    category: 'nhat_nguyet',
    beginner:
      'Thái Dương tọa tại cung Mão (giờ bình minh), biểu trưng cho sự nhiệt thành, tinh thần rõ ràng và khát vọng cống hiến công khai.',
    advanced:
      'Thái Dương cư Mão (thường đồng cung Thiên Lương), thuộc thế Nhật xuất phù tang / Nhật chiếu lôi môn. Rất hợp Xương/Khúc, Hóa Khoa, Lộc Tồn và Khôi/Việt; kỵ Hóa Kỵ cùng sát tinh tụ tập.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'nguyet-lang-thien-mon',
    name: 'Nguyệt Lãng Thiên Môn',
    category: 'nhat_nguyet',
    beginner:
      'Thái Âm tọa tại cung Hợi (trăng sáng giữa đêm), gợi nét tinh tế, trí tuệ sâu sắc, giàu cảm thụ và khuynh hướng tích lũy âm thầm.',
    advanced:
      'Thái Âm miếu địa tại Hợi tạo thế Nguyệt Lãng Thiên Môn. Đắc địa cho cả tài bạch và điền sản; cần tránh sát tinh hãm, Hóa Kỵ hoặc Không Kiếp làm nhiễu tính an định.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'tu-phu-trieu-vien',
    name: 'Tử Phủ Triều Viên',
    category: 'chinh_tinh',
    beginner:
      'Tử Vi và Thiên Phủ cùng nâng đỡ cung đang xét, biểu thị nền tảng vững vàng, khả năng điều phối và giữ gìn nguồn lực.',
    advanced:
      'Hình thành khi Tử Vi và Thiên Phủ đồng cung (Dần/Thân) hoặc cùng hội trong tam phương tứ chính. Phải xem kèm Tả/Hữu, Lộc/Mã và đặc biệt kỵ Thiên Phủ gặp Tuần/Triệt/Không Kiếp ("phủ phùng không").',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'phu-tuong-trieu-vien',
    name: 'Phủ Tướng Triều Viên',
    category: 'chinh_tinh',
    beginner:
      'Thiên Phủ và Thiên Tướng cùng tam hợp hỗ trợ, nhấn mạnh tinh thần trách nhiệm, sự đáng tin cậy và khả năng quản lý ổn định.',
    advanced:
      'Thiên Phủ và Thiên Tướng nằm trong tam hợp của cung xét. Chất lượng cách cục phụ thuộc vào cung giáp kề Thiên Tướng (Tài ấm vs Hình kỵ giáp ấn) và việc tránh Triệt/Tuần làm giảm uy tín.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'quan-than-khanh-hoi',
    name: 'Quân Thần Khánh Hội',
    category: 'cat_cach',
    beginner:
      'Tử Vi có đủ Tả Phù và Hữu Bật hỗ trợ, tượng trưng cho tinh thần hợp tác hiệu quả và dễ nhận sự phò tá khi gánh việc lớn.',
    advanced:
      'Tử Vi tọa thủ đồng thời hội chiếu hoặc giáp Tả Phù – Hữu Bật. Khi kèm thêm Xương/Khúc, Khôi/Việt, Tam Kỳ càng củng cố năng lực lãnh đạo điều phối; tránh hiểu thành bảo đảm tuyệt đối về địa vị.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'minh-chau-xuat-hai',
    name: 'Minh Châu Xuất Hải',
    category: 'nhat_nguyet',
    beginner:
      'Cung Mùi không có chính tinh nhưng đón ánh sáng của Thái Dương tại Mão và Thái Âm tại Hợi chiếu về, gợi nét linh hoạt và sáng suốt.',
    advanced:
      'Cung Mùi Vô Chính Diệu có tam hợp Mão (Thái Dương) – Hợi (Thái Âm) chiếu sáng. Cần xét thêm Tuần/Triệt, cát tinh hội chiếu và cung đối diện Sửu để đánh giá độ tụ khí của cách cục.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'thach-trung-an-ngoc',
    name: 'Thạch Trung Ẩn Ngọc',
    category: 'cat_cach',
    beginner:
      'Cự Môn tại Tý hoặc Ngọ kết hợp sao hóa cát (Lộc, Quyền hoặc Khoa), ví như ngọc ẩn trong đá — năng lực cần thời gian mài giũa mới bộc lộ rõ.',
    advanced:
      'Cự Môn miếu vượng tại Tý/Ngọ gặp Hóa Lộc, Hóa Quyền hoặc Hóa Khoa trong tam phương tứ chính. Phối hợp thêm Tuần/Triệt tùy trường phái giúp giảm tính khẩu thiệt; kỵ Hóa Kỵ cùng sát tinh tụ phá.',
    ruleId: 'stars.tu_hoa_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'loc-ma-giao-tri',
    name: 'Lộc Mã Giao Trì',
    category: 'tai_loc',
    beginner:
      'Tổ hợp Thiên Mã đi cùng Lộc Tồn hoặc Hóa Lộc, gợi mở cơ hội tạo giá trị qua dịch chuyển, giao thương hoặc mở rộng môi trường.',
    advanced:
      'Thiên Mã đồng cung hoặc hội chiếu cùng Lộc Tồn/Hóa Lộc trong tam phương tứ chính. Kỵ Thiên Mã gặp Tuần/Triệt/Đà La (chiết túc mã) hoặc Lộc ngộ Không Kiếp làm gián đoạn thành quả.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'tam-ky-gia-hoi',
    name: 'Tam Kỳ Gia Hội',
    category: 'cat_cach',
    beginner:
      'Ba sao Hóa Lộc, Hóa Quyền và Hóa Khoa cùng hội tụ về cung đang xét, tăng sự thuận lợi về chuyên môn, uy tín và khả năng nắm bắt cơ hội.',
    advanced:
      'Đủ bộ Hóa Lộc – Hóa Quyền – Hóa Khoa bản mệnh nằm trong tam phương tứ chính. Hiệu lực thực tế phụ thuộc vào độ sáng chính tinh mang hóa và việc không bị Hóa Kỵ/Không Kiếp xung phá nặng.',
    ruleId: 'stars.tu_hoa_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'song-loc-trieu-vien',
    name: 'Song Lộc Triều Viên',
    category: 'tai_loc',
    beginner:
      'Cả Lộc Tồn và Hóa Lộc cùng hội chiếu về một cung, nhấn mạnh khả năng tích lũy và sự nhạy bén với cơ hội tài chính.',
    advanced:
      'Lộc Tồn và Hóa Lộc đồng cung hoặc hội trong tam phương tứ chính. Lưu ý tránh Không Kiếp, Tuần, Triệt và cặp Kình – Đà giáp Lộc Tồn để đọc chính xác độ bền nguồn lực.',
    ruleId: 'stars.tu_hoa_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'toa-quy-huong-quy',
    name: 'Tọa Quý Hướng Quý',
    category: 'cat_cach',
    beginner:
      'Thiên Khôi và Thiên Việt đối chiếu nhau trên trục chính của cung xét, gợi ý cơ hội gặp người hướng dẫn và hỗ trợ đúng lúc.',
    advanced:
      'Một quý nhân (Khôi hoặc Việt) tọa thủ và quý nhân còn lại ở cung xung chiếu. Lưu ý cấu hình can Canh (theo quy tắc stars.khoi_viet_canh) có thể thay đổi vị trí Khôi/Việt bản mệnh.',
    ruleId: 'stars.khoi_viet_canh',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'dao-hong-hy-hoi',
    name: 'Đào Hồng Hỷ Hội',
    category: 'cat_cach',
    beginner:
      'Đào Hoa, Hồng Loan và Thiên Hỷ cùng hội về tam phương tứ chính, làm nổi bật sức hút cá nhân, óc thẩm mỹ và duyên giao tiếp.',
    advanced:
      'Bộ Đào – Hồng – Hỷ tụ đủ trong tam phương tứ chính. Tùy cung xét (Mệnh, Phu Thê, Quan Lộc) mà thiên về nghệ thuật, nhân duyên hay đối ngoại; cần cân bằng khi đi cùng Thiên Riêu/Hóa Kỵ/Thiên Không.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'van-tinh-cung-menh',
    name: 'Văn Tinh Hội Mệnh',
    category: 'hoc_van',
    beginner:
      'Nhóm sao học thuật (Văn Xương, Văn Khúc, Văn Tinh, Hóa Khoa) hội tụ về cung Mệnh, thuận lợi cho học tập, viết lách và phát triển chuyên môn.',
    advanced:
      'Cung Mệnh có tối thiểu hai sao trong bộ Xương – Khúc – Văn Tinh (LN) – Hóa Khoa hội chiếu tam phương tứ chính. Cần tránh Hóa Kỵ hoặc sát tinh làm phân tán khả năng tập trung.',
    ruleId: 'stars.ln_van_tinh_bugfix',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'menh-vo-chinh-dieu',
    name: 'Mệnh Vô Chính Diệu',
    category: 'vo_chinh_dieu',
    beginner:
      'Cung Mệnh không có chính tinh tọa thủ; tính cách linh hoạt, dễ thích nghi và chịu ảnh hưởng rõ từ môi trường xung quanh cũng như cung Thiên Di đối diện.',
    advanced:
      'Khi Mệnh Vô Chính Diệu phải mượn chính tinh cung Thiên Di xung chiếu làm tham khảo chính, kết hợp xét Tuần/Triệt (đắc không), cát/hung tinh thủ chiếu, tương quan Mệnh – Cục và cung Thân.',
    ruleId: 'stars.chinh_tinh_14',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'vo-chinh-dieu-dac-khong',
    name: 'Vô Chính Diệu Đắc Không',
    category: 'vo_chinh_dieu',
    beginner:
      'Cung Vô Chính Diệu gặp Tuần, Triệt hoặc sao Không, giúp gom lại sự tập trung và tạo nét độc lập, khác biệt so với lối mòn.',
    advanced:
      'Trong luận giải cổ truyền, cung Vô Chính Diệu gặp Tuần/Triệt/Địa Không/Thiên Không tạo thế tụ khí ("đắc không"). Vẫn phải đối chiếu độ sáng chính tinh cung xung chiếu và mức độ sát tinh kèm theo.',
    ruleId: 'stars.tuan_triet',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'kinh-da-giap-menh',
    name: 'Kình Đà Giáp Mệnh',
    category: 'luu_y',
    beginner:
      'Hai cung kề bên Mệnh có Kình Dương và Đà La (thường đi kèm Lộc Tồn ở Mệnh), nhắc nhở giữ tâm thế bình tĩnh, chủ động nhưng không vội vàng.',
    advanced:
      'Luôn xảy ra khi Lộc Tồn đóng tại Mệnh nên Kình Dương đứng trước 1 cung và Đà La đứng sau 1 cung. Vừa bảo vệ/tạo tính thận trọng của Lộc Tồn, vừa đòi hỏi cân bằng sự nóng nảy và do dự.',
    ruleId: 'stars.da_la_brightness_bugfix',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'khong-kiep-hoi-menh',
    name: 'Không Kiếp Hội Mệnh',
    category: 'luu_y',
    beginner:
      'Địa Không và Địa Kiếp cùng hội về tam phương tứ chính của Mệnh, gợi nhắc tính sáng tạo khác biệt đi kèm biến động nên cần kế hoạch dự phòng.',
    advanced:
      'Cặp Lục Sát Không – Kiếp hội chiếu trục Mệnh – Tài – Quan – Di. Cần xem độ sáng Đắc/Hãm tại Tứ Sinh/Tứ Mộ và năng lực hóa giải của cát tinh, Tuần/Triệt thay vì kết luận bi quan.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
  {
    id: 'ta-huu-giap-menh',
    name: 'Tả Hữu Giáp Mệnh',
    category: 'cat_cach',
    beginner:
      'Tả Phù và Hữu Bật nằm ở hai cung kề sát cung Mệnh, tượng trưng cho sự nâng đỡ gần gũi từ người thân, bạn bè hoặc cộng sự.',
    advanced:
      'Tả Phù và Hữu Bật giáp cung Mệnh (cung Phụ Mẫu và Huynh Đệ), gia tăng tính ổn định và hỗ trợ từ môi trường kế cận cho chính tinh thủ Mệnh.',
    ruleId: 'stars.phu_tinh_nam_phai',
    source: PRIMARY_SOURCE,
  },
];

const PATTERN_BY_ID = new Map(PATTERN_CATALOG.map((p) => [p.id, p]));

const LUC_SAT = ['Kình Dương', 'Đà La', 'Địa Không', 'Địa Kiếp', 'Hỏa Tinh', 'Linh Tinh'];
const GIAI_STARS = ['Hóa Khoa', 'Thiên Giải', 'Địa Giải', 'Giải Thần'];

function findStarInPalace(palace: Palace, name: string, note?: string): PatternEvidence | null {
  if (name === 'Tuần') {
    return palace.isTuan ? { star: 'Tuần', palace: palace.name, branch: palace.branch, note } : null;
  }
  if (name === 'Triệt') {
    return palace.isTriet ? { star: 'Triệt', palace: palace.name, branch: palace.branch, note } : null;
  }
  if (name === 'Vô Chính Diệu') {
    return palace.mainStars.length === 0
      ? { star: 'Vô Chính Diệu', palace: palace.name, branch: palace.branch, note }
      : null;
  }
  const found = natalStars(palace).find((s) => s.name === name);
  return found ? { star: found.name, palace: palace.name, branch: palace.branch, note } : null;
}

function findStarInPalaces(palaces: Palace[], name: string, note?: string): PatternEvidence | null {
  for (const p of palaces) {
    const hit = findStarInPalace(p, name, note);
    if (hit) return hit;
  }
  return null;
}

function findStarStatus(palaces: Palace[], name: string) {
  for (const p of palaces) {
    const found = natalStars(p).find((s) => s.name === name);
    if (found) return { palace: p, star: found };
  }
  return null;
}

function buildModifiers(target: Palace, tptc: Palace[]): string[] {
  const mods: string[] = [];
  if (target.isTuan) {
    mods.push(`Cung ${target.name} gặp Tuần — tiết giảm nhịp khởi đầu và làm dịu bớt độ gắt của sao.`);
  }
  if (target.isTriet) {
    mods.push(`Cung ${target.name} gặp Triệt — tạo lực ngắt mạch giai đoạn đầu, đòi hỏi điều chỉnh bền bỉ.`);
  }
  const satInTarget = LUC_SAT.filter((name) => findStarInPalace(target, name));
  if (satInTarget.length > 0) {
    mods.push(`Tại ${target.name} có sát tinh đồng cung: ${satInTarget.join(', ')}.`);
  }
  const satOther = tptc
    .filter((p) => p.branch !== target.branch)
    .flatMap((p) => LUC_SAT.filter((name) => findStarInPalace(p, name)).map((name) => `${name} (${p.name})`));
  if (satOther.length > 0) {
    mods.push(`Sát tinh hội chiếu trong tam phương tứ chính: ${satOther.join(', ')}.`);
  }
  const ky = findStarInPalaces(tptc, 'Hóa Kỵ');
  if (ky) {
    mods.push(`Có Hóa Kỵ tại ${ky.palace} — nhắc chú trọng kiểm chứng thông tin và giao tiếp rõ ràng.`);
  }
  const giai = GIAI_STARS.filter((name) => findStarInPalace(target, name));
  if (giai.length > 0) {
    mods.push(`Có sao điều hòa/giải tại ${target.name}: ${giai.join(', ')}.`);
  }
  return mods;
}

function dedupeEvidence(items: PatternEvidence[]): PatternEvidence[] {
  const seen = new Set<string>();
  const out: PatternEvidence[] = [];
  for (const item of items) {
    const key = `${item.star}|${item.branch}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

export function detectPatterns(
  chart: Chart,
  options: { branch?: number; level?: KnowledgeLevel } = {},
): DetectedPattern[] {
  const level: KnowledgeLevel = options.level ?? 'beginner';
  const menh = chart.palaces.find((p) => p.name === 'Mệnh') ?? chart.palaces[0];
  const target =
    options.branch !== undefined
      ? chart.palaces[((options.branch % 12) + 12) % 12]
      : menh;
  const rel = fullRelationsOf(target.branch);
  const tamHop = [target, chart.palaces[rel.tamHop[0]], chart.palaces[rel.tamHop[1]]];
  const opp = chart.palaces[rel.xungChieu];
  const tptc = tamPhuongTuChinh(chart, target.branch);
  const giap = [chart.palaces[rel.giapCung[0]], chart.palaces[rel.giapCung[1]]];
  const baseModifiers = buildModifiers(target, tptc);

  const detected: DetectedPattern[] = [];
  const push = (
    id: string,
    evidence: PatternEvidence[],
    conditionsMet: string[],
    customModifiers?: string[],
  ) => {
    const def = PATTERN_BY_ID.get(id);
    if (!def) return;
    detected.push({
      id: def.id,
      name: def.name,
      category: def.category,
      palace: target.name,
      branch: target.branch,
      evidence: dedupeEvidence(evidence),
      conditionsMet,
      modifiers: customModifiers ?? baseModifiers,
      meaning: def[level],
      ruleId: def.ruleId,
      source: def.source,
    });
  };

  // 1. Tử Phủ Vũ Tướng
  const tpvt = ['Tử Vi', 'Thiên Phủ', 'Vũ Khúc', 'Thiên Tướng']
    .map((s) => findStarInPalaces(tamHop, s))
    .filter((x): x is PatternEvidence => x !== null);
  if (tpvt.length >= 3) {
    push('tu-phu-vu-tuong', tpvt, [
      `Tam hợp ${target.name} hội ${tpvt.map((e) => e.star).join(', ')}.`,
    ]);
  }

  // 2. Sát Phá Liêm Tham
  const sptNames = ['Thất Sát', 'Phá Quân', 'Tham Lang'];
  const sptHits = sptNames.map((s) => findStarInPalaces(tamHop, s)).filter((x): x is PatternEvidence => x !== null);
  if (sptHits.length === 3) {
    const liem = findStarInPalaces(tamHop, 'Liêm Trinh');
    const ev = liem ? [...sptHits, liem] : sptHits;
    push('sat-pha-liem-tham', ev, [
      `Tam hợp ${target.name} hội đủ bộ ${ev.map((e) => e.star).join(', ')}.`,
    ]);
  }

  // 3. Cơ Nguyệt Đồng Lương
  const cndl = ['Thiên Cơ', 'Thái Âm', 'Thiên Đồng', 'Thiên Lương']
    .map((s) => findStarInPalaces(tamHop, s))
    .filter((x): x is PatternEvidence => x !== null);
  if (cndl.length >= 3) {
    push('co-nguyet-dong-luong', cndl, [
      `Tam hợp ${target.name} hội ${cndl.map((e) => e.star).join(', ')}.`,
    ]);
  }

  // 4. Cự Nhật
  const cuInTarget = findStarInPalace(target, 'Cự Môn');
  const nhatInTarget = findStarInPalace(target, 'Thái Dương');
  const cuInTptc = findStarInPalaces(tptc, 'Cự Môn');
  const nhatInTptc = findStarInPalaces(tptc, 'Thái Dương');
  if (cuInTarget && nhatInTarget) {
    push('cu-nhat', [cuInTarget, nhatInTarget], [
      `Cự Môn và Thái Dương đồng cung tại ${target.name} (${BRANCHES[target.branch]}).`,
    ]);
  } else if ((cuInTarget || nhatInTarget) && cuInTptc && nhatInTptc) {
    push('cu-nhat', [cuInTptc, nhatInTptc], [
      `Cự Môn (${cuInTptc.palace}) và Thái Dương (${nhatInTptc.palace}) hội chiếu tại ${target.name}.`,
    ]);
  }

  // 5. Nhật Nguyệt Tịnh Minh
  const nhatStatus = findStarStatus(tptc, 'Thái Dương');
  const nguyetStatus = findStarStatus(tptc, 'Thái Âm');
  const isBright = (s: string | null) => s === 'M' || s === 'V';
  if (
    nhatStatus &&
    nguyetStatus &&
    isBright(nhatStatus.star.status) &&
    isBright(nguyetStatus.star.status)
  ) {
    push(
      'nhat-nguyet-tinh-minh',
      [
        { star: 'Thái Dương', palace: nhatStatus.palace.name, branch: nhatStatus.palace.branch, note: `Độ sáng ${nhatStatus.star.status}` },
        { star: 'Thái Âm', palace: nguyetStatus.palace.name, branch: nguyetStatus.palace.branch, note: `Độ sáng ${nguyetStatus.star.status}` },
      ],
      [
        `Thái Dương (${nhatStatus.star.status}) tại ${nhatStatus.palace.name} và Thái Âm (${nguyetStatus.star.status}) tại ${nguyetStatus.palace.name} cùng sáng trong tam phương tứ chính.`,
      ],
    );
  }

  // 6. Nhật Chiếu Lôi Môn (Thái Dương tại Mão)
  if (target.branch === 3 && nhatInTarget) {
    push('nhat-chieu-loi-mon', [nhatInTarget], [
      `Thái Dương tọa thủ tại cung ${target.name} (địa chi Mão).`,
    ]);
  }

  // 7. Nguyệt Lãng Thiên Môn (Thái Âm tại Hợi)
  const nguyetInTarget = findStarInPalace(target, 'Thái Âm');
  if (target.branch === 11 && nguyetInTarget) {
    push('nguyet-lang-thien-mon', [nguyetInTarget], [
      `Thái Âm tọa thủ tại cung ${target.name} (địa chi Hợi).`,
    ]);
  }

  // 8. Tử Phủ Triều Viên
  const tuInTptc = findStarInPalaces(tptc, 'Tử Vi');
  const phuInTptc = findStarInPalaces(tptc, 'Thiên Phủ');
  if (tuInTptc && phuInTptc) {
    const mode = tuInTptc.branch === phuInTptc.branch ? 'đồng cung' : 'hội chiếu';
    push('tu-phu-trieu-vien', [tuInTptc, phuInTptc], [
      `Tử Vi (${tuInTptc.palace}) và Thiên Phủ (${phuInTptc.palace}) ${mode} trong tam phương tứ chính của ${target.name}.`,
    ]);
  }

  // 9. Phủ Tướng Triều Viên
  const phuInTh = findStarInPalaces(tamHop, 'Thiên Phủ');
  const tuongInTh = findStarInPalaces(tamHop, 'Thiên Tướng');
  if (phuInTh && tuongInTh) {
    push('phu-tuong-trieu-vien', [phuInTh, tuongInTh], [
      `Thiên Phủ (${phuInTh.palace}) và Thiên Tướng (${tuongInTh.palace}) cùng nằm trong tam hợp của ${target.name}.`,
    ]);
  }

  // 10. Quân Thần Khánh Hội (Tử Vi thủ cung + Tả/Hữu hội chiếu hoặc giáp)
  const tuInTarget = findStarInPalace(target, 'Tử Vi');
  if (tuInTarget) {
    const taTptc = findStarInPalaces(tptc, 'Tả Phù');
    const huuTptc = findStarInPalaces(tptc, 'Hữu Bật');
    const taGiap = findStarInPalaces(giap, 'Tả Phù');
    const huuGiap = findStarInPalaces(giap, 'Hữu Bật');
    if (taTptc && huuTptc) {
      push('quan-than-khanh-hoi', [tuInTarget, taTptc, huuTptc], [
        `Tử Vi thủ ${target.name}, hội đủ Tả Phù (${taTptc.palace}) và Hữu Bật (${huuTptc.palace}) trong tam phương tứ chính.`,
      ]);
    } else if (taGiap && huuGiap && taGiap.branch !== huuGiap.branch) {
      push('quan-than-khanh-hoi', [tuInTarget, taGiap, huuGiap], [
        `Tử Vi thủ ${target.name}, được Tả Phù (${taGiap.palace}) và Hữu Bật (${huuGiap.palace}) giáp hai bên.`,
      ]);
    }
  }

  // 11. Minh Châu Xuất Hải (Mùi VCD + Thái Dương Mão + Thái Âm Hợi)
  if (target.branch === 7 && target.mainStars.length === 0) {
    const sunAtMao = findStarInPalace(chart.palaces[3], 'Thái Dương');
    const moonAtHoi = findStarInPalace(chart.palaces[11], 'Thái Âm');
    if (sunAtMao && moonAtHoi) {
      push(
        'minh-chau-xuat-hai',
        [
          { star: 'Vô Chính Diệu', palace: target.name, branch: target.branch },
          sunAtMao,
          moonAtHoi,
        ],
        [
          `Cung ${target.name} (Mùi) Vô Chính Diệu, tam hợp có Thái Dương tại ${sunAtMao.palace} (Mão) và Thái Âm tại ${moonAtHoi.palace} (Hợi).`,
        ],
      );
    }
  }

  // 12. Thạch Trung Ẩn Ngọc (Cự Môn tại Tý/Ngọ + Hóa Lộc/Quyền/Khoa)
  if ((target.branch === 0 || target.branch === 6) && cuInTarget) {
    const tamKy = ['Hóa Lộc', 'Hóa Quyền', 'Hóa Khoa']
      .map((s) => findStarInPalaces(tptc, s))
      .filter((x): x is PatternEvidence => x !== null);
    if (tamKy.length > 0) {
      push('thach-trung-an-ngoc', [cuInTarget, ...tamKy], [
        `Cự Môn thủ ${target.name} (${BRANCHES[target.branch]}), có ${tamKy.map((e) => e.star).join(', ')} hội chiếu.`,
      ]);
    }
  }

  // 13. Lộc Mã Giao Trì
  const maInTptc = findStarInPalaces(tptc, 'Thiên Mã');
  const locTonInTptc = findStarInPalaces(tptc, 'Lộc Tồn');
  const hoaLocInTptc = findStarInPalaces(tptc, 'Hóa Lộc');
  const locEv = [locTonInTptc, hoaLocInTptc].filter((x): x is PatternEvidence => x !== null);
  if (maInTptc && locEv.length > 0) {
    const samePalace = locEv.some((l) => l.branch === maInTptc.branch);
    push('loc-ma-giao-tri', [maInTptc, ...locEv], [
      `Thiên Mã (${maInTptc.palace}) ${samePalace ? 'đồng cung' : 'hội chiếu'} cùng ${locEv.map((l) => `${l.star} (${l.palace})`).join(', ')}.`,
    ]);
  }

  // 14. Tam Kỳ Gia Hội
  const hoaLoc = findStarInPalaces(tptc, 'Hóa Lộc');
  const hoaQuyen = findStarInPalaces(tptc, 'Hóa Quyền');
  const hoaKhoa = findStarInPalaces(tptc, 'Hóa Khoa');
  if (hoaLoc && hoaQuyen && hoaKhoa) {
    push('tam-ky-gia-hoi', [hoaLoc, hoaQuyen, hoaKhoa], [
      `Tam phương tứ chính ${target.name} hội đủ Hóa Lộc (${hoaLoc.palace}), Hóa Quyền (${hoaQuyen.palace}), Hóa Khoa (${hoaKhoa.palace}).`,
    ]);
  }

  // 15. Song Lộc Triều Viên
  if (locTonInTptc && hoaLocInTptc) {
    push('song-loc-trieu-vien', [locTonInTptc, hoaLocInTptc], [
      `Cả Lộc Tồn (${locTonInTptc.palace}) và Hóa Lộc (${hoaLocInTptc.palace}) cùng hội trong tam phương tứ chính của ${target.name}.`,
    ]);
  }

  // 16. Tọa Quý Hướng Quý (Khôi – Việt xung chiếu target – opp)
  const khoiT = findStarInPalace(target, 'Thiên Khôi');
  const vietO = findStarInPalace(opp, 'Thiên Việt');
  const vietT = findStarInPalace(target, 'Thiên Việt');
  const khoiO = findStarInPalace(opp, 'Thiên Khôi');
  if (khoiT && vietO) {
    push('toa-quy-huong-quy', [khoiT, vietO], [
      `Thiên Khôi tọa ${target.name}, Thiên Việt xung chiếu từ ${opp.name}.`,
    ]);
  } else if (vietT && khoiO) {
    push('toa-quy-huong-quy', [vietT, khoiO], [
      `Thiên Việt tọa ${target.name}, Thiên Khôi xung chiếu từ ${opp.name}.`,
    ]);
  }

  // 17. Đào Hồng Hỷ Hội
  const dao = findStarInPalaces(tptc, 'Đào Hoa');
  const hong = findStarInPalaces(tptc, 'Hồng Loan');
  const hy = findStarInPalaces(tptc, 'Thiên Hỷ');
  if (dao && hong && hy) {
    push('dao-hong-hy-hoi', [dao, hong, hy], [
      `Đào Hoa (${dao.palace}), Hồng Loan (${hong.palace}) và Thiên Hỷ (${hy.palace}) cùng hội chiếu ${target.name}.`,
    ]);
  }

  // 18. Văn Tinh Hội Mệnh (chỉ xét cho Mệnh)
  if (target.name === 'Mệnh') {
    const vanHits = ['Văn Xương', 'Văn Khúc', 'Văn Tinh', 'Hóa Khoa']
      .map((s) => findStarInPalaces(tptc, s))
      .filter((x): x is PatternEvidence => x !== null);
    if (vanHits.length >= 2) {
      push('van-tinh-cung-menh', vanHits, [
        `Tam phương tứ chính Mệnh hội ${vanHits.map((e) => `${e.star} (${e.palace})`).join(', ')}.`,
      ]);
    }
  }

  // 19. Mệnh Vô Chính Diệu
  if (target.name === 'Mệnh' && target.mainStars.length === 0) {
    const borrowed = opp.mainStars.map((s) => ({
      star: s.name,
      palace: opp.name,
      branch: opp.branch,
      note: 'Chính tinh đối cung mượn tham khảo',
    }));
    push(
      'menh-vo-chinh-dieu',
      [{ star: 'Vô Chính Diệu', palace: target.name, branch: target.branch }, ...borrowed],
      [
        `Cung Mệnh không có chính tinh tọa thủ; mượn tham khảo chính tinh từ cung ${opp.name} (${opp.mainStars.map((s) => s.name).join(', ') || 'không có'}).`,
      ],
    );
  }

  // 20. Vô Chính Diệu Đắc Không
  if (target.mainStars.length === 0) {
    const voidHits = ['Tuần', 'Triệt', 'Địa Không', 'Thiên Không']
      .map((s) => findStarInPalace(target, s))
      .filter((x): x is PatternEvidence => x !== null);
    if (voidHits.length > 0) {
      push(
        'vo-chinh-dieu-dac-khong',
        [{ star: 'Vô Chính Diệu', palace: target.name, branch: target.branch }, ...voidHits],
        [
          `Cung ${target.name} Vô Chính Diệu và đồng cung với ${voidHits.map((e) => e.star).join(', ')}.`,
        ],
      );
    }
  }

  // 21. Kình Đà Giáp Mệnh
  if (target.name === 'Mệnh') {
    const k0 = findStarInPalace(giap[0], 'Kình Dương');
    const d1 = findStarInPalace(giap[1], 'Đà La');
    const d0 = findStarInPalace(giap[0], 'Đà La');
    const k1 = findStarInPalace(giap[1], 'Kình Dương');
    if ((k0 && d1) || (d0 && k1)) {
      const pair = k0 && d1 ? [k0, d1] : [d0!, k1!];
      const loc = findStarInPalace(target, 'Lộc Tồn');
      push('kinh-da-giap-menh', loc ? [loc, ...pair] : pair, [
        `Hai cung giáp kề Mệnh có ${pair.map((e) => `${e.star} (${e.palace})`).join(' và ')}.`,
      ]);
    }
  }

  // 22. Không Kiếp Hội Mệnh
  if (target.name === 'Mệnh') {
    const khong = findStarInPalaces(tptc, 'Địa Không');
    const kiep = findStarInPalaces(tptc, 'Địa Kiếp');
    if (khong && kiep) {
      push('khong-kiep-hoi-menh', [khong, kiep], [
        `Tam phương tứ chính Mệnh có cả Địa Không (${khong.palace}) và Địa Kiếp (${kiep.palace}).`,
      ]);
    }
  }

  // 23. Tả Hữu Giáp Mệnh
  if (target.name === 'Mệnh') {
    const ta0 = findStarInPalace(giap[0], 'Tả Phù');
    const huu1 = findStarInPalace(giap[1], 'Hữu Bật');
    const huu0 = findStarInPalace(giap[0], 'Hữu Bật');
    const ta1 = findStarInPalace(giap[1], 'Tả Phù');
    if ((ta0 && huu1) || (huu0 && ta1)) {
      const pair = ta0 && huu1 ? [ta0, huu1] : [huu0!, ta1!];
      push('ta-huu-giap-menh', pair, [
        `Hai cung giáp kề Mệnh có ${pair.map((e) => `${e.star} (${e.palace})`).join(' và ')}.`,
      ]);
    }
  }

  return detected;
}
