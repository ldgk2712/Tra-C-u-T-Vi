export interface ReadingTopic {
  id: string;
  /** Tên gửi cho dịch vụ AI, giữ nguyên bản cũ. */
  name: string;
  label: string;
  qs: string[];
}

export const getSelfTopics = (viewYear: string): ReadingTopic[] => [
  { id: 'tim-hieu-ban-than', name: 'A. Tìm hiểu bản thân', label: 'Tìm hiểu bản thân', qs: ['Tính cách & khuynh hướng', 'Thử thách cá tính, hành trình', 'Yếu tố tác động cuộc đời', 'Nợ nghiệp'] },
  { id: 'su-nghiep-tien-tai', name: 'B. Sự nghiệp & tiền tài', label: 'Sự nghiệp và tiền tài', qs: ['Tổng quan tài phú, sự nghiệp', 'Con người trong công việc', 'Ngành nghề phù hợp', 'Điểm mạnh nổi trội', 'Nhận định, lời khuyên sự nghiệp'] },
  { id: 'tinh-duyen-hon-nhan', name: 'C. Tình duyên & hôn nhân', label: 'Tình duyên và hôn nhân', qs: ['Bạn trong tình yêu', 'Ai bị thu hút bởi bạn?', 'Những kiểu người thường gặp trong tình yêu?', 'Cá tính, chính tinh phù hợp', 'Tổng quan bạn đời', 'Nhận định hôn nhân', 'Tính cách con cái'] },
  { id: 'xu-huong-dai-van', name: 'D. Xu hướng đại vận', label: 'Xu hướng đại vận', qs: ['Diễn biến 40 năm', 'Thiên thời địa lợi', 'Biểu đồ 10 năm tới'] },
  { id: `tieu-van-${viewYear}`, name: `E. Tiểu vận ${viewYear}`, label: `Tiểu vận ${viewYear}`, qs: [`Tổng quan ${viewYear}`, `Sự nghiệp ${viewYear}`, `Tiền bạc ${viewYear}`, `Tình cảm ${viewYear}`, `Vận hạn ${viewYear}`] },
  { id: 'cau-hoi-su-nghiep', name: 'F. Câu hỏi sự nghiệp', label: 'Môi trường và đòn bẩy sự nghiệp', qs: ['Môi trường phù hợp', 'Bạn có hợp tổ chức truyền thống', 'Yếu tố đòn bẩy sự nghiệp', 'Bạn có nên học cao'] },
  { id: 'cau-hoi-tien-tai', name: 'G. Câu hỏi tiền tài', label: 'Làm chủ, thừa hưởng và nhà cửa', qs: ['Tiềm năng giàu có', 'Bạn có hợp làm chủ?', 'Bạn có được thừa hưởng', 'Bạn có hợp làm về bất động sản?', 'Xu hướng nhà cửa'] },
  { id: 'cau-hoi-xuat-ngoai', name: 'H. Câu hỏi xuất ngoại', label: 'Đi xa và xuất ngoại', qs: ['Đánh giá cơ hội xa xứ', 'Bạn có nên đi xa phát triển', 'Năm có lợi cho di chuyển'] },
];
