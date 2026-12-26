# Quy tắc Tử Vi đang dùng

14 chính tinh, phụ tinh, Tứ Hóa bản mệnh, Tuần, Triệt, vòng Tràng Sinh và Tiểu Hạn do thư viện `tuvi-neo` 1.0.7 an. Âm lịch đổi bằng `@dqcai/vn-lunar`. Phần tự viết nằm trong `src/core`.

| Quy tắc | Cách tính | Tệp |
|---|---|---|
| Đại Vận | Khởi tại Mệnh, tuổi khởi bằng số Cục, mỗi cung 10 năm. Dương Nam, Âm Nữ đi thuận; Âm Nam, Dương Nữ đi nghịch | `chart.ts` |
| Can của 12 cung | Ngũ hổ độn theo can năm, khởi từ cung Dần | `canChi.ts` |
| Tương quan Mệnh – Cục | So ngũ hành nạp âm năm sinh với hành của Cục | `chart.ts` |
| Sao lưu | 11 sao theo can và chi của năm xem | `annualStars.ts` |
| Tứ Hóa theo can cung | Dùng cùng bảng Tứ Hóa với bản mệnh | `tuHoa.ts` |

## Đã sửa so với phiên bản trước

| Vấn đề | Trước | Sau | Căn cứ |
|---|---|---|---|
| Lưu Bạch Hổ | Chi năm + 6 (đối cung Lưu Thái Tuế) | Chi năm + 8 (đối cung Lưu Tang Môn) | [Cách an các sao lưu](https://hieunguyen711.wordpress.com/2021/01/11/cach-an-cac-sao-luu-trong-tu-vi-ly-so/); [Viettopreview](https://viettopreview.vn/cac-sao-luu-trong-tu-vi.html) cho năm 2026 tại Dần. Chủ sản phẩm duyệt ngày 26/12/2026 |
| Can của 12 cung | Lấy trường `CanCung` của `tuvi-neo`, lệch so với ngũ hổ độn | Tính theo ngũ hổ độn, khởi từ cung Dần | Khớp lá số tham chiếu có trong repo. Chủ sản phẩm duyệt ngày 26/12/2026 |
| Mất toàn bộ sao lưu | Các năm có can Kỷ, Quý hoặc chi Tý, Sửu, Tỵ (ví dụ 2020, 2021, 2023, 2025, 2029) không hiện sao lưu nào | Hiện đủ 11 sao | Lỗi so sánh chính tả (Kỹ/Kỷ, Quí/Quý, Tí/Tý, Sữu/Sửu), không phải đổi công thức |
| Can Chi tháng, giờ | Trống với năm hoặc ngày có can Kỷ, Quý | Có đủ | Cùng lỗi chính tả trên |

## Cần người am hiểu xác minh

Các điểm sau được giữ nguyên như phiên bản trước vì chưa đủ căn cứ để đổi.

1. **Sinh từ 23:00 đến 23:59.** Tính theo ngày người dùng nhập. Nhiều nơi tính sang ngày hôm sau.
2. **Tháng nhuận.** Dùng số tháng như tháng chính. Có trường phái tính nửa sau tháng nhuận sang tháng kế.
3. **Khôi, Việt của can Canh.** Bản mệnh an tại Ngọ và Dần, sao lưu an tại Sửu và Mùi. Hai cách đều có người dùng, nhưng nên thống nhất một cách.
4. **Chủ Mệnh.** Lấy theo chi năm sinh, và Mão, Dậu cho Văn Xương. Có sách lấy theo chi của cung Mệnh, và cho Văn Khúc.
5. **Bảng độ sáng.** Lấy theo `tuvi-neo`; các sách khác nhau, nhất là với phụ tinh.

Phiên bản trước có trường "nguyệt hạn" nhưng không có công thức thật phía sau, nên đã bỏ khỏi giao diện.
