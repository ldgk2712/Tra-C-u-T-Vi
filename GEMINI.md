# AstroTuVi: hướng dẫn cho người và AI viết code

Sản phẩm lập và luận giải lá số Tử Vi bằng tiếng Việt. Đọc `README.md` để chạy, `docs/QUY-TAC-TU-VI.md` trước khi động tới `src/core`.

## Nguyên tắc dữ liệu

1. Không đổi công thức an sao khi chưa được chủ sản phẩm duyệt. Test `tests/unit/golden.test.ts` khóa kết quả hiện tại.
2. **Đại Vận** được tính đúng một chỗ, trong `src/core/chart.ts`, và lưu ở `palace.daiVanStart`. Giao diện và prompt chỉ đọc giá trị này, không tự tính lại. (Bản hướng dẫn cũ yêu cầu coi Đại Vận là dữ liệu có sẵn, còn code lại tính ở nhiều nơi. Kết quả tính đã được đối chiếu và trùng với dữ liệu Đại Vận của `tuvi-neo`.)
3. Không dùng dữ liệu giả. Lá số lỗi thì ném `ChartError` và báo cho người dùng.
4. Không hiển thị điểm số, phần trăm hay dự báo không tính được từ lá số.
5. Nội dung AI luôn gắn nhãn "Diễn giải của AI". Căn cứ phải theo dạng `[[Tên sao|Tên cung]]` để được đối chiếu.
6. AI chỉ được gọi từ `server/`, qua `server/ai/gateway.ts`, và chỉ bằng model miễn phí. Mọi model mới phải qua `paidRisk` trong `server/ai/config.ts`. Không điều khiển ứng dụng ChatGPT, Claude, Gemini bằng cookie, token đăng nhập hay trình duyệt tự động; chỉ qua hàng đợi trong `server/queue/`. Không đưa khóa, tên hay ngày sinh dương lịch của người dùng ra ngoài.

## Ngôn ngữ thiết kế

- Hướng: Premium Oriental × Modern Analytics. Giấy ngà, mực, vàng đồng, đỏ son. Màu, chữ và khoảng cách lấy từ `@theme` trong `src/index.css`.
- Tiêu đề: Noto Serif Display. Nội dung và số: Be Vietnam Pro. Chữ Hán chỉ dùng cho 12 địa chi.
- Phân tầng bằng đường kẻ mảnh và khoảng trắng, hạn chế thẻ có khung. Không gradient sặc sỡ, không họa tiết trang trí vô nghĩa.
- Năm màu ngũ hành chỉ dùng cho ngũ hành, và luôn đi kèm chữ.
- Thiết kế cho điện thoại trước. Vùng chạm tối thiểu 44px, tương phản chữ tối thiểu 4,5:1.
- Lời văn: ngắn, cụ thể, dùng "bạn". Không hứa hẹn, không dọa dẫm.

## Trước khi mở pull request

`npm run typecheck && npm test && npm run test:e2e`, thêm `npm run test:rules` nếu sửa `firestore.rules`.
