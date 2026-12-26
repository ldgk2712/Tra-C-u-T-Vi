# AstroTuVi

Lập lá số Tử Vi từ ngày giờ sinh, xem 12 cung, Đại Vận và sao lưu từng năm, rồi đọc luận giải do AI viết trên đúng lá số đó.

- **Phần tính toán** (`src/core`) an sao theo quy tắc cố định, không có AI.
- **Phần luận giải** do Gemini viết ở máy chủ. Mỗi căn cứ `[[sao|cung]]` được đối chiếu lại với lá số; căn cứ sai bị gạch.

## Chạy trên máy

Cần Node.js 22 trở lên.

```bash
npm install
cp .env.example .env.local   # điền GEMINI_API_KEY
npm run dev                  # http://localhost:3000
```

Không có `GEMINI_API_KEY` thì mọi phần khác vẫn chạy; riêng luận giải và hỏi đáp báo là chưa bật.

## Chạy production

```bash
npm ci
npm run build
npm start
```

`npm start` chạy một máy chủ Node duy nhất, phục vụ cả giao diện lẫn API. Kiểm tra sống: `GET /api/health`.

| Biến môi trường | Mặc định | Ý nghĩa |
|---|---|---|
| `GEMINI_API_KEY` | trống | Khóa Gemini, chỉ máy chủ đọc |
| `GEMINI_MODEL` | `gemini-3.6-flash` | Mô hình dùng để luận giải |
| `AI_GUEST_PER_HOUR` | `12` | Lượt AI mỗi giờ cho một địa chỉ IP chưa đăng nhập |
| `AI_MEMBER_PER_HOUR` | `60` | Lượt AI mỗi giờ cho một tài khoản |
| `AI_TOTAL_PER_DAY` | `2000` | Trần lượt AI mỗi ngày của cả máy chủ |
| `PORT` | `3000` | Cổng |

Giới hạn lượt nằm trong bộ nhớ của từng tiến trình. Nếu chạy nhiều bản song song, trần thực tế nhân lên theo số bản. Máy chủ tin một lớp proxy đứng trước (Cloud Run, Render…) để lấy IP thật.

### Firebase

Cấu hình web nằm ở `firebase-applet-config.json` (đây là thông tin công khai, không phải khóa bí mật).

1. Thêm tên miền của trang vào Firebase Console, mục Authentication, Settings, Authorized domains.
2. Triển khai `firestore.rules` lên đúng database ghi ở `firestoreDatabaseId`. Ứng dụng vẫn chạy với rules cũ, nhưng rules mới chặn dữ liệu sai định dạng và trường lạ.

## Kiểm thử

| Lệnh | Kiểm tra |
|---|---|
| `npm run typecheck` | Kiểu dữ liệu |
| `npm test` | An sao (264 lá số chụp từ bản cũ), API, giới hạn lượt, xác thực |
| `npm run test:rules` | Firestore rules trên emulator (cần Java 11+) |
| `npm run test:e2e` | Các luồng chính trong trình duyệt, trên bản build production |
| `npm run test:account` | Đăng nhập và đồng bộ hồ sơ trên emulator (cần Java 11+) |

Lần đầu chạy hai lệnh cuối: `npx playwright install chromium`.

## Cấu trúc

```
src/core/        Bộ máy an sao và phân tích, không phụ thuộc giao diện
src/services/    Hồ sơ (trình duyệt hoặc Firestore), gọi API luận giải
src/components/  Giao diện theo từng phần: home, overview, chart, reading, ui
src/pages/       Các trang
server/          API Gemini, xác thực, giới hạn lượt, phục vụ bản build
docs/            Quy tắc Tử Vi đang dùng và các điểm cần xác minh
```
