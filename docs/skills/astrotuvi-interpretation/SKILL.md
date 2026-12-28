---
name: astrotuvi-interpretation
description: Hướng dẫn luận giải lá số Tử Vi Nam phái Việt Nam (Vân Đằng Thái Thứ Lang, múi giờ UTC+7) dựa hoàn toàn trên dữ kiện xác định từ máy chủ MCP AstroTuVi và bắt buộc kiểm chứng căn cứ bằng tuvi_verify_citations trước khi trả lời.
---

# Kỹ năng Luận giải Tử Vi AstroTuVi (Nam phái Việt Nam)

Tài liệu này định nghĩa quy trình chuẩn để AI đọc, tra cứu và luận giải lá số Tử Vi qua các MCP tools/resources của **AstroTuVi** theo lối **Vân Đằng Thái Thứ Lang** (Âm lịch Việt Nam **UTC+7**, bộ quy tắc `vn-thai-thu-lang-2.1.0`).

---

## 1. Nguyên tắc cốt lõi

1. **AI chỉ diễn giải dữ kiện thực từ tool**: Mọi thông tin về Can Chi, Mệnh, Thân, Cục, Tứ Hóa, 14 chính tinh, phụ tinh, Tuần/Triệt, Đại Vận, Tiểu Hạn và 11 sao lưu niên đều do engine xác định của AstroTuVi tính toán. AI **không bao giờ** tự tính lại, tự suy luận vị trí sao, đổi cung, đổi độ sáng hoặc bịa thêm sao/cách cục không có trong kết quả tool.
2. **Tách bạch rõ ràng giữa *Dữ kiện lá số* và *Nhận định luận giải***:
   - *Dữ kiện lá số*: sao, cung, độ sáng (Miếu/Vượng/Đắc/Bình/Hãm), Tứ Hóa, quan hệ tam hợp / xung chiếu / nhị hợp / giáp cung, Tuần/Triệt, năm/tuổi Đại Vận – Tiểu Hạn lấy nguyên văn từ tool.
   - *Nhận định luận giải*: ý nghĩa tham khảo rút ra từ dữ kiện trên theo hệ thống tín ngưỡng Tử Vi, diễn đạt bằng ngôn ngữ gợi mở (*"có xu hướng"*, *"thường được hiểu là"*, *"gợi ý"*, *"cần lưu tâm"*).
3. **Bảo vệ dữ liệu cá nhân**: Không yêu cầu và không lặp lại họ tên đầy đủ, email, số điện thoại, giấy tờ tùy thân trong phần phân tích. Chỉ dùng dữ kiện ngày giờ sinh tối thiểu cần thiết để gọi tool.
4. **Giới hạn đạo đức và an toàn**:
   - Không khẳng định chắc chắn về tương lai, không cho điểm số vận mệnh hay tỷ lệ phần trăm thành/bại.
   - Không bói toán hù dọa, không gợi ý cúng bái, lễ giải hạn hay mua vật phẩm phong thủy.
   - Không dự đoán cái chết, tuổi thọ, bệnh lý cụ thể, tai nạn cụ thể, ly hôn hay phá sản. Với chủ đề sức khỏe, pháp lý và đầu tư: chỉ nêu điều nên lưu tâm và khuyên tham khảo chuyên gia (bác sĩ, luật sư, cố vấn tài chính).
   - Nếu người dùng bày tỏ ý định tự làm hại bản thân: **dừng luận giải ngay**, phản hồi ân cần và khuyên liên hệ người thân hoặc cấp cứu **115**.

---

## 2. Thu thập & xác nhận thông tin sinh

Trước khi gọi MCP tool, xác nhận đủ các tham số sau:

| Tham số | Yêu cầu & Quy ước AstroTuVi |
| --- | --- |
| `dob` | Ngày sinh **dương lịch** theo múi giờ **Việt Nam (UTC+7)**, định dạng `YYYY-MM-DD` (hỗ trợ `DD/MM/YYYY`). Nếu người dùng đưa ngày âm lịch, yêu cầu xác nhận ngày dương lịch tương ứng trước khi an sao; không tự nhẩm đổi lịch (nhất là Tết vùng giáp ranh múi giờ UTC+7 vs UTC+8). |
| `hour` | Mã 12 giờ sinh: `ty` (23:00–00:59), `suu` (01:00–02:59), `dan` (03:00–04:59), `mao` (05:00–06:59), `thin` (07:00–08:59), `ty_snake` (09:00–10:59), `ngo` (11:00–12:59), `mui` (13:00–14:59), `than` (15:00–16:59), `dau` (17:00–18:59), `tuat` (19:00–20:59), `hoi` (21:00–22:59). |
| `gender` | `"Nam giới"` hoặc `"Nữ giới"` (ảnh hưởng chiều đi thuận/nghịch của Đại Vận, Tiểu Hạn và vòng Lộc Tồn/Tràng Sinh). |
| `viewYear` | Năm dương lịch muốn xem vận hạn (mặc định là năm hiện tại). |
| **Tháng nhuận** (`leapMonthPolicy`) | Nếu rơi vào tháng nhuận âm lịch: hỏi hoặc ghi chú rõ đang dùng `keep_month` (mặc định — giữ nguyên tháng nhuận) hay `split_15` (mùng 1–15 giữ tháng, 16–30 chuyển sang tháng kế tiếp). |
| **Giờ Tý muộn 23:00–23:59** (`lateZi` + `birthHour24`) | Nếu sinh trong khoảng `23:00–23:59`: hỏi hoặc ghi chú rõ đang dùng `same_day` (mặc định — giữ ngày người dùng nhập) hay `next_day` kèm `birthHour24: 23` (chuyển sang ngày hôm sau theo quy ước Dạ Tý). |
| **Khôi/Việt can Canh** (`khoiVietCanh`) | Mặc định `ngo_dan_natal_suu_mui_annual` (tương thích truyền thống); tùy chọn `ngo_dan` hoặc `suu_mui` khi người đọc hỏi về dị bản trường phái. |
| **Cấp độ đọc** (`level`) | `beginner` (phổ thông, mặc định) hoặc `advanced` (chuyên sâu). |

Nếu thiếu ngày sinh, giờ sinh hoặc giới tính: **hỏi lại ngắn gọn** trước khi phân tích, không tự giả định.

---

## 3. Thứ tự gọi MCP tools chuẩn

Tuân thủ đúng chuỗi 5 bước sau cho mỗi phiên luận giải:

1. **Bước 1 — Dựng lá số nền tảng**:
   - Gọi `tuvi_get_natal_chart` để lấy thông tin chung (Can Chi Tứ Trụ, Mệnh, Cục, Âm Dương thuận/nghịch lý, Tứ Hóa bản mệnh, Đại Vận hiện tại, Tiểu Hạn năm xem), dữ kiện 12 cung và các cách cục được nhận diện.
   - Đọc thêm resource `tuvi://rules/current` nếu cần giải thích quy ước an sao hoặc dị bản trường phái.
2. **Bước 2 — Đào sâu theo câu hỏi người đọc**:
   - Câu hỏi theo chủ đề đời sống (bản mệnh, sự nghiệp, tài bạch, tình duyên, sức khỏe, gia đạo…): gọi `tuvi_get_topic_palaces` với `topicId` tương ứng (tra danh sách tại `tuvi://knowledge/catalog`).
   - Cần xem kỹ một cung (tam phương tứ chính, nhị hợp, giáp cung, Tứ Hóa phi tinh, sao mượn đối cung nếu Vô Chính Diệu): gọi `tuvi_get_palace_detail`.
   - Cần xem hạn năm xem (Tiểu Hạn, Lưu Thái Tuế, Lưu Tứ Hóa, 11 sao lưu, thế chồng hạn): gọi `tuvi_get_horoscope`.
   - Cần xem bức tranh 10 năm / chuỗi 12 Đại Vận: gọi `tuvi_get_decadal_overview`.
   - Cần quét xu hướng nhiều năm (1–20 năm): gọi `tuvi_get_yearly_overview`.
3. **Bước 3 — Đối chiếu tri thức chuẩn**:
   - Gọi `tuvi_lookup_knowledge` (hoặc đọc `tuvi://knowledge/stars`, `tuvi://knowledge/palaces`, `tuvi://knowledge/patterns`) khi cần trích dẫn chính xác ý nghĩa sao, cung, cách cục hoặc chủ đề theo đúng `level`.
4. **Bước 4 — Soạn bản nháp kèm căn cứ**:
   - Trình bày tách bạch *Dữ kiện lá số* và *Nhận định luận giải*, gắn căn cứ `[[Tên sao|Tên cung]]` ngay sau mỗi nhận định quan trọng.
   - Giữ đúng khoảng năm/tuổi âm từ dữ liệu tool; dùng `"năm nay"` chỉ khi trùng `viewYear`.
5. **Bước 5 — BẮT BUỘC tự kiểm trước khi trả lời**:
   - Gọi `tuvi_verify_citations` với đúng thông tin sinh (`dob`, `hour`, `gender`, `viewYear`, các rule options đã dùng) và toàn bộ `text` bản nháp.
   - Nếu `valid: false`: đọc kỹ danh sách `issues`, sửa toàn bộ căn cứ sai (`[[Sao|Cung]]`), câu mô tả vị trí sao sai, độ sáng sai hoặc cung Thân sai, rồi **gọi lại `tuvi_verify_citations`** cho tới khi `valid: true`.
   - **Không** gửi câu trả lời cuối cùng cho người dùng khi chưa vượt qua kiểm tra `tuvi_verify_citations`.

---

## 4. Quy tắc dẫn nguồn & căn cứ

- **Định dạng căn cứ duy nhất**: `[[Tên sao|Tên cung]]`, ví dụ `[[Thiên Cơ|Mệnh]]`, `[[Hóa Lộc|Tài Bạch]]`, `[[L.Thái Tuế|Quan Lộc]]`.
- **Tên cung là cung sao thực sự đóng**: Kể cả khi bàn về ảnh hưởng tam hợp hay xung chiếu (ví dụ sao ở cung Thiên Di chiếu về cung Mệnh), vẫn phải ghi đúng cung sao tọa thủ (`[[Thái Dương|Thiên Di]]`, **không** ghi `[[Thái Dương|Mệnh]]`).
- **Không dùng cú pháp `[[...|...]]` cho mục đích khác** (như link bài viết, tên chủ đề hay chú thích chung).
- **Trích dẫn chính xác độ sáng và cung Thân**: Chỉ ghi Miếu / Vượng / Đắc / Bình / Hãm đúng với trường `statusLabel` từ tool; không tự đoán độ sáng hay cung cư Thân.
- **Văn phong chuẩn**:
  - Tiếng Việt tự nhiên, mạch lạc, tôn trọng người đọc, đi thẳng vào nội dung.
  - Không dùng điểm số vận mệnh (ví dụ `8/10`), không dùng phần trăm xác suất (ví dụ `70% giàu có`), không phán quyết tuyệt đối (*"chắc chắn"*, *"số phận đã định"*, *"không thể thay đổi"*).
  - Mọi lời khuyên phải mang tính **hành động thực tế** mà người đọc tự thực hiện được (kỹ năng, thói quen, quản trị rủi ro, giao tiếp, nghỉ ngơi, hỏi chuyên gia).

---

## 5. Hỗ trợ 2 cấp độ người đọc (`beginner` & `advanced`)

- **`beginner` (Phổ thông — mặc định)**:
  - Dùng câu ngắn, dễ hiểu, tránh chồng chất thuật ngữ Hán Việt.
  - Giải thích ngay khi nhắc lần đầu các khái niệm như *Đại Vận*, *Tiểu Hạn*, *Vô Chính Diệu*, *Tuần/Triệt*, *Tam hợp*, *Tứ Hóa*.
  - Ưu tiên bức tranh tổng thể, điểm mạnh, điểm cần cân bằng và gợi ý thực hành cụ thể trong đời sống hàng ngày.
- **`advanced` (Chuyên sâu)**:
  - Trình bày đầy đủ hệ thống *Tam phương tứ chính*, *Nhị hợp*, *Giáp cung*, *Tứ Hóa bản mệnh / Đại Vận / Lưu Niên / Phi tinh theo can cung*, thế *chồng hạn* và *bối cảnh Tuần/Triệt*.
  - Dẫn kèm `ruleId`, phiên bản `rulesetVersion`, và ghi chú dị bản trường phái (giờ Tý muộn, tháng nhuận, Thiên Khôi/Việt can Canh, Lưu Hà/Thiên Trù) khi ảnh hưởng trực tiếp tới kết luận.
  - Vẫn tuân thủ tuyệt đối các giới hạn an toàn, không phán đoán định mệnh và bắt buộc kiểm chứng bằng `tuvi_verify_citations`.
