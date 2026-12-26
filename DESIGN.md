# AstroTuVi: hệ thiết kế "Tử Viên"

Nguồn tham chiếu duy nhất cho giao diện. Token nằm ở `src/index.css`; khi hai nơi lệch nhau, sửa cả hai.

## Ý tưởng

Tử Vi (紫微) là "ngôi sao tím", ngự ở Tử Vi Viên giữa trời đêm. Từ đó có ba quyết định:

1. **Tím Huế là màu thương hiệu.** Đây là màu duy nhất không thuộc ngũ hành, nên thao tác (tím) không bao giờ lẫn với dữ liệu (năm màu hành).
2. **Thiên Bàn là khoảng trời đêm** ở giữa một bàn sứ sáng. Mọi thứ khác lặng để khối này nổi lên.
3. **Bàn 12 cung là ngôn ngữ xuyên suốt.** Form nhập giờ sinh, lá số, bản thu nhỏ ở Tổng quan và logo đều là cùng một bàn.

Đã cân nhắc và loại: Oriental Editorial (đỏ son trùng hành Hỏa), Celestial Heritage (vàng đồng trùng hành Thổ, nền tối mỏi mắt khi đọc lâu), Personal Analytics (rõ nhưng thành SaaS chung chung; giữ lại cách đếm sao thật).

## Màu

| Token | Hex | Dùng cho |
|---|---|---|
| `nen` | `#E9EFF0` | Nền trang, men sứ lạnh |
| `mat` | `#FAFCFC` | Mặt ô cung, ô nhập |
| `muc` / `muc-phu` | `#1F1A29` / `#5A5566` | Chữ chính / phụ |
| `ke` / `vien` | `#B4C1C6` / `#73818A` | Kẻ phân tách / viền ô nhập |
| `tim` / `tim-dam` / `tim-nhat` | `#5E2D63` / `#47204B` / `#EFE4F0` | Hành động và lựa chọn / hover / nền liên quan |
| `dem` / `dem-nhat` | `#1B1428` / `#2A2139` | Thiên Bàn / ô nhập trên nền đêm |
| `kim` `moc` `thuy` `hoa` `tho` | `#5C6773` `#1D6B4A` `#1B4F8A` `#B4262C` `#8A5A0B` | **Chỉ** dành cho ngũ hành của sao |

- Lớp `.on-dem` và `.on-tim` tự đổi năm màu hành sang bản sáng. Mọi cặp chữ/nền đạt tối thiểu 4.5:1.
- Không gradient, không kính mờ. Đỏ cảnh báo dùng `loi` (`#9B1C31`) và luôn đi kèm chữ.
- Không dùng màu làm tín hiệu duy nhất: tên hành và trạng thái luôn có chữ ở phần chi tiết.

## Chữ

- **Manuale** (500, 700): tiêu đề, tên chính tinh, bài luận giải. Luôn `lining-nums`, tắt ligature. Chọn sau khi so 14 font bằng chuỗi có ở, ờ, ớ, ổ: Alegreya và Fraunces đặt lệch dấu trên ơ nên bị loại.
- **Be Vietnam Pro** (400, 500, 600): giao diện, sao phụ, số liệu.
- Thang: 12 · 13 · 14 · 16 · 18 · 22 · 28 · 36 · 52. Nhỏ nhất 12px. Bài đọc 18px, tối đa 68 ký tự một dòng.
- Tiêu đề màu mực. Chỉ tên của thứ **đang được chọn** (cung, đại vận, bài đọc) dùng tím.
- Viết hoa đầu câu. Không dùng nhãn VIẾT HOA giãn chữ, không eyebrow trên tiêu đề, không tô màu một từ trong tiêu đề.

## Khoảng cách và bố cục

- Bước 4px; nhịp chính 8 · 16 · 24 · 40 · 64. Khung tối đa 1360px, lề 16 / 24 / 40.
- Phân nhóm bằng khoảng trắng và một đường kẻ 1px, không bằng card. Không đổ bóng, trừ lớp nổi (hộp thoại, chat, thông báo).
- Bo góc: 0 cho bàn 12 cung, 4px cho nút và ô nhập, 8px cho lớp nổi.
- Vùng chạm tối thiểu 44px trên mobile.

## Bàn 12 cung

- Thứ tự cố định: Tỵ Ngọ Mùi Thân / Thìn … Dậu / Mão … Tuất / Dần Sửu Tý Hợi.
- Ba mật độ theo bề rộng của **bàn** (container query), không theo màn hình: gọn (< 600px: tên cung, chính tinh, tuổi đại vận), vừa (600–839px: sao phụ chảy dòng), đủ (≥ 840px: cát trái, hung phải).
- Ô không bao giờ cắt sao: hàng tự cao lên.
- Chọn một cung thì ô đó nền tím, ba cung tam hợp và xung chiếu nền tím nhạt, đường nối vẽ xuyên Thiên Bàn (liền: tam hợp, đứt: xung chiếu).
- Sao lưu in nghiêng, tiền tố "L.". Tuần/Triệt gắn ở cạnh chung của hai cung, vắt nửa trên viền khi hai cung nằm ngang hàng.
- **Bàn rút gọn** (`PalaceMap`): chỉ tên cung, dùng để chọn bài ở Luận giải và làm hình ở màn hình trống.
- Trên mobile, một thanh tím dính đáy luôn cho biết cung vừa chọn và dẫn xuống phần chi tiết.

## Thành phần

- **Nút**: chính (tím đặc), phụ (viền), chữ. Một màn hình chỉ có một nút chính. Nhãn nói đúng việc sẽ xảy ra: "Lập lá số", "Luận giải cung Mệnh".
- **Điều hướng**: thanh trên từ 768px; thanh dưới 5 mục trên mobile.
- **Trạng thái**: loading nói đang làm gì; empty nói bước tiếp theo; lỗi nói nguyên nhân và có nút thử lại, dùng chung `ErrorBox`.
- **Icon**: Lucide, nét 1.75, chỉ khi giúp nhận ra hành động. Không đặt icon trang trí trên tiêu đề.

## Dữ liệu

- Chỉ hiển thị giá trị do `chartGenerator` trả về hoặc đếm trực tiếp từ đó. Không chấm điểm vận mệnh.
- Biểu đồ đếm sao luôn ghi rõ "số sao, không phải điểm tốt xấu".
- Không vẽ tỷ lệ ngũ hành toàn lá số: mọi lá số đều có cùng bộ sao nên tỷ lệ luôn như nhau.
- Thiếu dữ liệu thì nói thiếu, không thay bằng dữ liệu mẫu. Lá số mẫu luôn có nhãn.

## Chuyển động

- Một khoảnh khắc riêng: đường tam hợp tỏa ra từ cung vừa chọn (450ms). Còn lại chỉ đổi màu 150ms và lớp nổi trượt 200ms.
- `prefers-reduced-motion` tắt toàn bộ.
