# Quy tắc Tử Vi đang dùng

14 chính tinh, phụ tinh, Tứ Hóa bản mệnh, Tuần, Triệt, vòng Tràng Sinh và Tiểu Hạn do thư viện `tuvi-neo` 1.0.7 an. Âm lịch mặc định đổi bằng `@dqcai/vn-lunar` (giới hạn an toàn `1800–2199`), có thêm chế độ thuần thiên văn UTC+7 (`astronomicalLunar.ts`, Jean Meeus Ch. 49 + NASA ΔT). Phần tự viết và danh mục 15 quy tắc chuẩn nằm trong `src/core` (`src/core/rules.ts`, phiên bản `vn-thai-thu-lang-2.2.0`, cấu hình qua `ChartRuleOptions`). Xem thêm báo cáo đối chiếu mã nguồn mở tại [`EXTERNAL-RESEARCH.md`](./EXTERNAL-RESEARCH.md).

| Quy tắc | Cách tính | Tệp |
|---|---|---|
| Bộ quy tắc chuẩn | `TUVI_RULESET` (`vn-thai-thu-lang-2.2.0`, 15 quy tắc), `ChartRuleOptions` (`lateZi`, `leapMonthPolicy`, `khoiVietCanh`, `calendarSource`, `menhChuMode`, `thanChuMode`) | `rules.ts` |
| Lịch thiên văn UTC+7 | Tùy chọn `calendarSource: 'astronomical_utc7'` (Jean Meeus Ch. 49, 25+14 số hạng, NASA Espenak-Meeus ΔT, không bảng tra) | `astronomicalLunar.ts` |
| Đại Vận | Khởi tại Mệnh, tuổi khởi bằng số Cục, mỗi cung 10 năm. Dương Nam, Âm Nữ đi thuận; Âm Nam, Dương Nữ đi nghịch | `chart.ts` |
| Can của 12 cung | Ngũ hổ độn theo can năm, khởi từ cung Dần | `canChi.ts` |
| Tương quan Mệnh – Cục | So ngũ hành nạp âm năm sinh với hành của Cục | `chart.ts` |
| Sao lưu | 11 sao theo can và chi của năm xem (hỗ trợ tùy chọn `khoiVietCanh`) | `annualStars.ts` |
| Tứ Hóa theo can cung | Dùng cùng bảng Tứ Hóa với bản mệnh | `tuHoa.ts` |
| Miền lịch & năm xem | `lunar.ts` chặn cứng `1800–2199` (tránh 225 mục hex cụt ở `TK13–TK18` của `@dqcai/vn-lunar`); `assertViewYear` cho phép `1899–2220` | `lunar.ts`, `chart.ts` |

## Đã sửa so với phiên bản trước

| Vấn đề | Trước | Sau | Căn cứ |
|---|---|---|---|
| Lưu Niên Văn Tinh (`Văn Tinh`) can Nhâm | Đóng tại cung **Dậu** (trùng Đinh/Kỷ do mảng cứng `pos[8] = 10` trong `tuvi-neo`) | Đóng tại cung **Dần** (`Lộc Tồn + 3`, ngũ hành Hỏa) | *Tử Vi Đẩu Số Tân Biên* (Vân Đằng Thái Thứ Lang), Cụ Thiên Lương, `lasotuvi`, `iztro`. Duyệt v2.1.0 ngày 28/12/2026 |
| Độ sáng sao Đà La tại cung Tỵ (tuổi Đinh, Kỷ) | Gán nhầm Đắc địa (`Đ`) do chuỗi lỗi `"5b286a"` trong `tuvi-neo` | Sửa về Hãm địa (`H`); Đà La chỉ Đắc (`Đ`) tại Tứ Mộ (`Sửu, Thìn, Mùi, Tuất`) | *Tử Vi Đẩu Số Tân Biên* và đồng thuận Nam/Bắc phái. Duyệt v2.1.0 ngày 28/12/2026 |
| Lưu Bạch Hổ | Chi năm + 6 (đối cung Lưu Thái Tuế) | Chi năm + 8 (đối cung Lưu Tang Môn) | [Cách an các sao lưu](https://hieunguyen711.wordpress.com/2021/01/11/cach-an-cac-sao-luu-trong-tu-vi-ly-so/); [Viettopreview](https://viettopreview.vn/cac-sao-luu-trong-tu-vi.html) cho năm 2026 tại Dần. Chủ sản phẩm duyệt ngày 26/12/2026 |
| Can của 12 cung | Lấy trường `CanCung` của `tuvi-neo`, lệch so với ngũ hổ độn | Tính theo ngũ hổ độn, khởi từ cung Dần | Khớp lá số tham chiếu có trong repo. Chủ sản phẩm duyệt ngày 26/12/2026 |
| Mất toàn bộ sao lưu | Các năm có can Kỷ, Quý hoặc chi Tý, Sửu, Tỵ (ví dụ 2020, 2021, 2023, 2025, 2029) không hiện sao lưu nào | Hiện đủ 11 sao | Lỗi so sánh chính tả (Kỹ/Kỷ, Quí/Quý, Tí/Tý, Sữu/Sửu), không phải đổi công thức |
| Can Chi tháng, giờ | Trống với năm hoặc ngày có can Kỷ, Quý | Có đủ | Cùng lỗi chính tả trên |
| Miền năm lịch & năm xem | `lunar.ts` không chặn năm ngoài `1800–2199`; `assertViewYear` chặn năm âm `1899` và giới hạn `2200` | `lunar.ts` ném `ChartError` ngoài `1800–2199`; `assertViewYear` chấp nhận `1899–2220` | Kiểm toán `@dqcai/vn-lunar` (225 mục hex cụt giai đoạn `1200–1799`) và trường hợp sinh tháng 1/1900 (`lunar.year = 1899`). Duyệt v2.1.0 ngày 28/12/2026 |

## Cần người am hiểu xác minh

Các điểm sau được giữ nguyên mặc định như phiên bản trước vì là quy ước trường phái (các mục 1–3 đã hỗ trợ cấu hình tùy chọn qua `ChartRuleOptions` / `generateChartWithRules`):

1. **Sinh từ 23:00 đến 23:59.** Mặc định `lateZi: 'same_day'` (tính theo ngày người dùng nhập). Hỗ trợ `'next_day'` khi `birthHour24 === 23`.
2. **Tháng nhuận.** Mặc định `leapMonthPolicy: 'keep_month'` (dùng số tháng như tháng chính). Hỗ trợ `'split_15'` (tính nửa sau tháng nhuận sau ngày 15 sang tháng kế).
3. **Khôi, Việt của can Canh.** Mặc định `khoiVietCanh: 'ngo_dan_natal_suu_mui_annual'` (bản mệnh Ngọ/Dần, sao lưu Sửu/Mùi). Hỗ trợ thống nhất `'ngo_dan'` hoặc `'suu_mui'`.
4. **Chủ Mệnh & Chủ Thân.** Mặc định `menhChuMode: 'year_branch_xuong'` (chi năm sinh, Mão/Dậu là Văn Xương) và `thanChuMode: 'ty_hoa'` (năm Tý/Ngọ là Hỏa Tinh — khớp `tuvi-neo` và `iztro`). Hỗ trợ tùy chọn `year_branch_khuc`, `menh_branch_khuc` (theo chi cung Mệnh, *Toàn Thư* / `iztro`) và `ty_linh` (năm Tý là Linh Tinh).
5. **Nguồn lịch Âm Việt Nam.** `@dqcai/vn-lunar` phản ánh lịch sử Việt Nam (UTC+8 trước 1968, UTC+7 từ 1968 theo Nghị định 121-CP). Kiểm chứng bằng Jean Meeus Ch. 49 (1968–2100) khớp **1.644 / 1.645 tháng Sóc**, chỉ khác duy nhất `2054-05-07` (`17:00:23 UTC` = `00:00:23 UTC+7` ngày 08/05, trong sai số ΔT). Có tùy chọn `calendarSource: 'astronomical_utc7'` nếu muốn dùng UTC+7 thuần thiên văn cho mọi năm.
6. **Bảng độ sáng & dị bản Lưu Hà / Thiên Trù.** Độ sáng phụ tinh lấy theo `tuvi-neo` (đã sửa lỗi Đà La tại Tỵ); Lưu Hà/Thiên Trù giữ bảng mặc định và ghi nhận dị bản trong `TUVI_RULESET` (`stars.luu_ha_thien_tru_variants`).

Phiên bản trước có trường "nguyệt hạn" nhưng không có công thức thật phía sau, nên đã bỏ khỏi giao diện.
