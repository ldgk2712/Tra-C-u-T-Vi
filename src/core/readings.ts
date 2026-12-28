import { PALACE_IDS } from './constants';

export type ReadingKind = 'holistic' | 'self' | 'palace' | 'deep';

export interface ReadingRequest {
  kind: ReadingKind;
  /** '' với tổng luận; id chủ đề; mã cung; hoặc `<chủ đề>.<số thứ tự câu hỏi>` với luận chuyên sâu. */
  topic: string;
}

export interface Topic { id: string; title: string; questions: string[] }

/** `{year}` được thay bằng năm xem của lá số. */
export const SELF_TOPICS: Topic[] = [
  {
    id: 'tim-hieu-ban-than',
    title: "Tìm hiểu bản thân",
    questions: ["Tính cách & khuynh hướng", "Thử thách cá tính, hành trình", "Yếu tố tác động cuộc đời", "Bài học hay lặp lại"],
  },
  {
    id: 'su-nghiep-tien-tai',
    title: "Sự nghiệp & tiền tài",
    questions: ["Tổng quan tài phú, sự nghiệp", "Con người trong công việc", "Ngành nghề phù hợp", "Điểm mạnh nổi trội", "Nhận định, lời khuyên sự nghiệp"],
  },
  {
    id: 'tinh-duyen-hon-nhan',
    title: "Tình duyên & hôn nhân",
    questions: ["Bạn trong tình yêu", "Ai bị thu hút bởi bạn?", "Những kiểu người thường gặp trong tình yêu?", "Cá tính, chính tinh phù hợp", "Tổng quan bạn đời", "Nhận định hôn nhân", "Tính cách con cái"],
  },
  {
    id: 'xu-huong-dai-van',
    title: "Xu hướng đại vận",
    questions: ["Diễn biến 40 năm", "Thiên thời địa lợi", "Xu hướng 10 năm tới"],
  },
  {
    id: 'tieu-van',
    title: "Tiểu vận {year}",
    questions: ["Tổng quan {year}", "Sự nghiệp {year}", "Tiền bạc {year}", "Tình cảm {year}", "Điều cần lưu ý trong {year}"],
  },
  {
    id: 'cau-hoi-su-nghiep',
    title: "Câu hỏi sự nghiệp",
    questions: ["Môi trường phù hợp", "Bạn có hợp tổ chức truyền thống", "Yếu tố đòn bẩy sự nghiệp", "Bạn có nên học cao"],
  },
  {
    id: 'cau-hoi-tien-tai',
    title: "Câu hỏi tiền tài",
    questions: ["Tiềm năng giàu có", "Bạn có hợp làm chủ?", "Bạn có được thừa hưởng", "Bạn có hợp làm về bất động sản?", "Xu hướng nhà cửa"],
  },
  {
    id: 'cau-hoi-xuat-ngoai',
    title: "Câu hỏi xuất ngoại",
    questions: ["Đánh giá cơ hội xa xứ", "Bạn có nên đi xa phát triển", "Năm có lợi cho di chuyển"],
  },
];

export const DEEP_TOPICS: Topic[] = [
  {
    id: 'health',
    title: 'Sức khỏe',
    questions: [
      "Theo cung Tật Ách, tôi nên lưu tâm giữ gìn điều gì về sức khỏe?",
      "Tôi dễ gặp vấn đề về tinh thần, stress, mất ngủ hay lo âu không?",
      "Giai đoạn nào trong đời cần đặc biệt giữ gìn sức khỏe?",
      "Lá số nhắc tôi cẩn trọng điều gì khi đi lại và làm việc có rủi ro?",
      "Tôi nên chú ý lối sống nào để “giảm hạn” và giữ phong độ tốt hơn?",
    ],
  },
  {
    id: 'family',
    title: 'Gia đạo',
    questions: [
      "Quan hệ của tôi với cha mẹ thực chất là duyên sâu hay nghiệp nặng?",
      "Tôi có gánh trách nhiệm lớn với gia đình không?",
      "Trong nhà ai là quý nhân của tôi?",
      "Tôi hợp sống gần gia đình hay ra riêng sẽ tốt hơn?",
      "Về hậu vận, gia đạo của tôi yên ổn hay dễ có biến động?",
    ],
  },
  {
    id: 'siblings',
    title: 'Anh chị em và họ hàng',
    questions: [
      "Quan hệ với anh chị em có hòa hợp lâu dài không?",
      "Tôi có được nhờ họ hàng hay thường phải tự lực?",
      "Trong họ có ai là người nâng đỡ hoặc cản trở tôi không?",
      "Về lâu dài, tôi nên gần hay giữ khoảng cách với một số mối quan hệ họ hàng?",
    ],
  },
  {
    id: 'friends',
    title: 'Bạn bè, quý nhân, tiểu nhân',
    questions: [
      "Tôi dễ gặp quý nhân trong môi trường nào?",
      "Kiểu người nào thường mang cơ hội đến cho tôi?",
      "Tôi có số bị tiểu nhân, nói xấu, ganh ghét không?",
      "Khi hợp tác, tôi nên tránh kiểu người nào?",
      "Những mối quan hệ xã hội nào nên giữ, mối nào nên buông?",
    ],
  },
  {
    id: 'education',
    title: 'Học tập và phát triển bản thân',
    questions: [
      "Tôi hợp học theo hướng hàn lâm, kỹ thuật, sáng tạo hay thực chiến?",
      "Tôi có số học cao, nghiên cứu sâu, lấy bằng cấp/chứng chỉ không?",
      "Giai đoạn nào học thêm là có lợi nhất?",
      "Tôi nên đầu tư vào kỹ năng nào thì cuộc đời “bật” nhanh nhất?",
      "Tôi học tốt khi tự học, có người dẫn dắt, hay trong môi trường cạnh tranh?",
    ],
  },
  {
    id: 'business',
    title: 'Kinh doanh và hợp tác',
    questions: [
      "Tôi hợp làm một mình hay lập nhóm/đồng sáng lập?",
      "Nếu hợp tác làm ăn, tôi nên đóng vai trò gì?",
      "Tôi có dễ gặp rủi ro khi hùn hạp không?",
      "Mô hình kiếm tiền nào hợp hơn: dịch vụ, sản phẩm, thương mại, đầu tư, tư vấn?",
      "Tôi nên ưu tiên tích lũy an toàn hay chấp nhận mạo hiểm có tính toán?",
    ],
  },
  {
    id: 'assets',
    title: 'Tài sản và đầu tư',
    questions: [
      "Tôi giữ tiền tốt hay kiếm được nhưng khó giữ?",
      "Tôi có xu hướng hao tài vì cảm xúc, người thân hay quyết định vội?",
      "Tôi hợp đầu tư dài hạn hay ngắn hạn?",
      "Tôi có dễ gặp vận may nhờ tài sản, giấy tờ, đất cát, cổ phần không?",
      "Khi có tiền lớn, tôi nên ưu tiên mua tài sản hay đầu tư cho bản thân?",
    ],
  },
  {
    id: 'legal',
    title: 'Pháp lý và rủi ro',
    questions: [
      "Tôi có dễ dính tranh chấp giấy tờ, hợp đồng, pháp lý không?",
      "Có giai đoạn nào cần cực kỳ cẩn thận khi ký kết không?",
      "Tôi có nên bảo lãnh, đứng tên hộ, cho vay, hùn vốn với người thân không?",
      "Rủi ro lớn nhất đời tôi thường đến từ người hay từ quyết định của chính mình?",
    ],
  },
  {
    id: 'marriage',
    title: 'Hôn nhân sâu hơn',
    questions: [
      "Tôi kết hôn sớm hay muộn sẽ thuận hơn?",
      "Hôn nhân của tôi bền nhờ tình cảm, trách nhiệm hay giá trị chung?",
      "Tôi dễ lặp lại mô thức tình cảm nào cần tránh?",
      "Sau cưới, tôi có xu hướng hy sinh nhiều hay nắm quyền chủ động?",
      "Hôn nhân của tôi nên ưu tiên đồng điệu cảm xúc hay hỗ trợ thực tế?",
    ],
  },
  {
    id: 'children',
    title: 'Con cái sâu hơn',
    questions: [
      "Tôi có duyên con cái sớm hay muộn?",
      "Tôi có mấy giai đoạn thuận lợi cho chuyện sinh con?",
      "Quan hệ giữa tôi và con cái thiên về yêu thương, nghiêm khắc hay xa cách?",
      "Tôi có dễ lo nghĩ hoặc hy sinh quá nhiều vì con không?",
      "Về sau tôi có được nhờ con cái không?",
    ],
  },
  {
    id: 'environment',
    title: 'Nơi ở và môi trường sống',
    questions: [
      "Tôi hợp sống ở thành phố lớn, nơi yên tĩnh, gần nước hay vùng năng động?",
      "Chỗ ở ảnh hưởng mạnh đến vận của tôi không?",
      "Tôi thay đổi nơi ở nhiều có tốt hay nên ổn định?",
      "Tôi hợp môi trường cạnh tranh cao hay nhịp sống chậm, bền?",
      "Khi chọn nơi ở, nên ưu tiên hướng phát triển nghề nghiệp hay sự an ổn tinh thần?",
    ],
  },
  {
    id: 'timing',
    title: 'Thời điểm quyết định lớn',
    questions: [
      "Giai đoạn nào thuận hơn để cân nhắc đổi việc, khởi nghiệp, cưới hỏi, mua nhà?",
      "Giai đoạn nào nên tiến nhanh, giai đoạn nào nên phòng thủ?",
      "Khi nào tôi nên “án binh bất động” thay vì cố bứt phá?",
      "Trong vài năm tới, mốc nào là bước ngoặt lớn nhất?",
      "Nếu chỉ được chọn một quyết định quan trọng trong 1-3 năm tới, tôi nên ưu tiên gì?",
    ],
  },
  {
    id: 'spiritual',
    title: 'Tâm linh và bài học đời sống',
    questions: [
      "Bài học lớn nhất đời tôi phải học là gì?",
      "Tôi dễ mắc kẹt ở nỗi sợ, cái tôi, hay sự do dự?",
      "Mẫu lặp nào trong đời tôi cứ quay lại?",
      "Điều gì tôi càng cố giữ càng mất, càng buông càng thuận?",
      "Tôi nên tu dưỡng ở điểm nào thì vận tự mở hơn?",
    ],
  },
  {
    id: 'wealth-redefinition',
    title: 'Tái định nghĩa về tiền bạc',
    questions: [
      "Theo cung Tài Bạch và Quan Lộc, nguồn thu nhập chính của tôi hợp thiên về công sức trực tiếp, chuyên môn hay quản trị nguồn lực?",
      "Xét Đại Vận hiện tại và cung Tài Bạch, trong 5 năm tới tôi nên ưu tiên tích lũy, củng cố năng lực hay mở rộng quy mô có kiểm soát?",
      "Từ cấu trúc cung Tài Bạch, Mệnh và Phúc Đức, thói quen tư duy nào dễ làm giảm khả năng tích lũy bền vững của tôi?",
      "Theo các sao thủ và hội chiếu ở Tài Bạch – Điền Trạch, kiểu quyết định chi tiêu hoặc đầu tư nào tôi cần tiết chế để giữ tiền tốt hơn?",
      "Phối hợp cung Mệnh, Quan Lộc và Tài Bạch, tôi cần rèn luyện phẩm chất và vị thế nghề nghiệp nào để nâng chất lượng thu nhập lâu dài?",
      "Xét Tiểu Hạn và sao lưu năm xem trên trục Quan Lộc – Tài Bạch, trọng tâm tài chính nên ưu tiên trong 12 tháng tới là gì?",
      "Cấu trúc Tài Bạch – Điền Trạch – Phúc Đức của tôi có thuận với việc xây dựng tài sản tích lũy dài hạn hay hợp dòng tiền chủ động từ nghề nghiệp?",
      "Đối chiếu chuỗi Đại Vận qua các cung Tài Bạch, Quan Lộc và Điền Trạch, những giai đoạn nào thuận hơn cho tích lũy và giai đoạn nào cần thận trọng?",
    ],
  },
];

export const SUGGESTED_QUESTIONS = [
  'Tôi hợp tự lập hay làm cùng người khác?',
  'Đại Vận hiện tại nhắc tôi ưu tiên điều gì?',
  'Tôi nên tránh nhất kiểu quyết định nào?',
  'Cung Quan Lộc của tôi nói gì về cách làm việc?',
  'Điểm mù lớn nhất của tôi là gì?',
  'Nên bắt đầu thay đổi từ thói quen nào?',
];

export interface ResolvedReading { title: string; questions: string[] }

/** Trả về null nếu yêu cầu không nằm trong danh mục, để máy chủ từ chối. */
export function resolveReading({ kind, topic }: ReadingRequest, viewYear: number, palaceName: (id: string) => string): ResolvedReading | null {
  const fill = (text: string) => text.replaceAll('{year}', String(viewYear));
  if (kind === 'holistic') return topic === '' ? { title: 'Tổng luận lá số', questions: [] } : null;
  if (kind === 'palace') {
    return (PALACE_IDS as readonly string[]).includes(topic) ? { title: `Cung ${palaceName(topic)}`, questions: [] } : null;
  }
  if (kind === 'self') {
    const found = SELF_TOPICS.find((t) => t.id === topic);
    return found ? { title: fill(found.title), questions: found.questions.map(fill) } : null;
  }
  if (kind === 'deep') {
    const [id, index] = topic.split('.');
    const question = DEEP_TOPICS.find((t) => t.id === id)?.questions[Number(index)];
    return question ? { title: question, questions: [question] } : null;
  }
  return null;
}

/** Khóa lưu trữ, an toàn cho đường dẫn trường của Firestore. */
export const readingKey = ({ kind, topic }: ReadingRequest, viewYear: number) =>
  [kind, topic.replace(/[^a-z0-9]+/gi, '_') || 'all', viewYear].join('__');
