# AstroTuVi: hệ thiết kế "Thiên văn đồ"

Nguồn tham chiếu cho giao diện. Token nằm ở `src/index.css`; khi hai nơi lệch nhau, sửa cả hai.

## Ý tưởng

Tử Vi (紫微) lấy tên từ Tử Vi Viên, vùng trời quanh thiên cực Bắc mà người xưa vẽ thành cung vua với hai bức tường. Giao diện là một bản thiên văn đồ:

1. **Giữa lá số là bầu trời thật lúc sinh.** 531 sao và các chòm sao Trung Hoa xoay theo ngày giờ sinh, bị cắt bởi đúng đường chân trời ở Hà Nội. Người sinh ra đứng dưới chân trời. Đây là nét nhận diện: bỏ logo vẫn còn khoảng trời mực giữa 12 ô sáng.
2. **Độ sáng của sao vẽ như cấp sao trên atlas.** Miếu có tia, Vượng đặc to, Đắc đặc nhỏ, Bình nửa đặc, Hãm rỗng. Cùng ký hiệu đó đếm sao ở trang Đại vận.
3. **Ô men ghép trên nền ngọc.** Lá số, form giờ sinh, danh sách và lịch năm cùng một kiểu ghép: mảng đặc, khe 3px. Khe hở thay cho đường kẻ, viền và bóng.

Đã dựng thật và loại sau critique độc lập (thang 50): Pháp lam Huế (32, màu tiêu đề ô lẫn với màu ngũ hành của sao), Editorial (31, đẹp nhưng không riêng của Tử Vi). Giữ lại từ hai bản đó: câu kết luận cỡ lớn ở Tổng quan, tuổi hiện tại phóng to trên dải đại vận, mảng màu đặc.

## Màu

| Token | Hex | Dùng cho |
|---|---|---|
| `ngoc` / `ngoc-dam` | `#98C0AB` / `#7FAA94` | Nền trang, mặt đất dưới chân trời / chặng đời đã qua |
| `men` / `lien` | `#F6FAF4` / `#D9EADF` | Mặt ô, giấy đọc bài / cung tam hợp và xung chiếu, hàng phụ |
| `muc` / `muc-phu` | `#13211C` / `#35463E` | Chữ, bầu trời, mục đang mở / chữ phụ |
| `son` / `son-dam` | `#B92D1A` / `#8F2012` | Nút chính và thứ đang chọn / hover, chữ trên nền ngọc |
| `tia` / `duong` | `#FF6A4D` / `#E2452B` | Tuổi hiện tại trên nền mực / đường tam hợp |
| `kim` `moc` `thuy` `hoa` `tho` | `#56616B` `#13683F` `#17509A` `#B8261D` `#7F5508` | **Chỉ** dành cho ngũ hành |

- Tên sao có màu hành chỉ đặt trên `men`, `lien` hoặc trong `.on-muc` (tự đổi sang bản sáng). Không đặt trên `ngoc` vì thiếu tương phản.
- Lỗi dùng `loi` (`#8F1026`), viền trong 3px, luôn kèm chữ.
- Không gradient, kính mờ, bóng đổ.

## Chữ

- Một họ duy nhất: **Encode Sans** biến thiên cả độ đậm và độ rộng. Tiêu đề dùng `chu-lon` (800, rộng 106%); trong ô lá số dùng bản hẹp 75–90% để tên sao không gãy dòng.
- Nhỏ nhất 12px (chỉ trong lá số). Giao diện 16px, bài luận giải 18px, tối đa 68 ký tự một dòng.
- Viết hoa đầu câu. Không nhãn VIẾT HOA giãn chữ, không dòng nhỏ trên tiêu đề.
- Chữ nằm trên đường nối dùng `.nhan-dat`: viền chữ bằng màu nền, như nhãn bản đồ. Ghép cả dòng thành một chuỗi, vì viền của đoạn sau sẽ đè lên đoạn trước.

## Bố cục

- Lá số luôn đứng đầu trang và chiếm nhiều chỗ nhất. Bàn tự đổi mật độ theo bề rộng của nó: dưới 600px chỉ chính tinh và Tứ Hóa, từ 600px thêm sao phụ chảy dòng, từ 840px chia cát trái, hung phải.
- Từ 1280px, chi tiết cung ghép vào bên phải bàn như một ô nữa. Dưới đó, chi tiết nằm ngay dưới bàn.
- Dưới 640px, các mảng ghép tràn sát mép màn hình.
- Bo góc 0–2px. Một nút đỏ cho mỗi nhóm thao tác, việc phụ là chữ gạch chân.

## Bầu trời

- Dữ liệu ở `src/data/sky.ts`, trích từ d3-celestial (BSD-3, giấy phép ở `public/licenses/`). Phép chiếu ở `src/lib/sky.ts`.
- Lá số không hỏi nơi sinh nên luôn tính theo Hà Nội và phải ghi rõ điều đó (`SkyNote`). Lấy giữa canh giờ. Bầu trời không tham gia an sao.
- Khi xuất ảnh, truyền `still` để nhãn dùng thuộc tính SVG thay cho container query.

## Chuyển động

Chỉ hai chỗ có nghĩa: bầu trời xoay tới giờ sinh, đường tam hợp tỏa ra từ cung vừa chọn. Tắt hết khi người dùng chọn giảm chuyển động.

## Khả năng tiếp cận

- Chữ và nền đạt WCAG AA. Trên màn hình cảm ứng, vùng bấm cao từ 40px.
- Trạng thái không bao giờ chỉ dựa vào màu: cung đang chọn có viền dày, đường nối khác kiểu nét, sao có ký hiệu và chữ M V Đ B H.
- Không có điểm số vận mệnh. Mọi con số là số sao, số tuổi, số năm có thật trên lá số.
