# AstroTuVi

Lập lá số Tử Vi từ ngày giờ sinh, xem 12 cung, Đại Vận và sao lưu từng năm, rồi đọc luận giải do AI viết trên đúng lá số đó.

- **Phần tính toán** (`src/core`) an sao theo quy tắc cố định, không có AI.
- **Phần luận giải** do AI viết, gọi từ máy chủ qua một gateway chỉ dùng model miễn phí (Gemini, Groq, OpenRouter, Ollama) và tự chuyển nơi khác khi một nơi hết lượt. Xem [docs/AI-GATEWAY.md](docs/AI-GATEWAY.md). Có thể thay bằng hàng đợi để chủ trang viết bằng ứng dụng Claude, ChatGPT hay Gemini của mình, xem [docs/HANG-DOI-AI.md](docs/HANG-DOI-AI.md). Mỗi căn cứ `[[sao|cung]]` được đối chiếu lại với lá số; căn cứ sai bị gạch.

## Chạy trên máy

Cần Node.js 22 trở lên.

```bash
npm install
cp .env.example .env.local   # điền ít nhất một khóa AI
npm run dev                  # http://localhost:3000
```

Không có khóa AI nào thì mọi phần khác vẫn chạy; riêng luận giải và hỏi đáp báo là chưa bật.

## Chạy production

```bash
npm ci
npm run build
npm start
```

`npm start` chạy một máy chủ Node duy nhất, phục vụ cả giao diện lẫn API. Kiểm tra sống: `GET /api/health`.

| Biến môi trường | Mặc định | Ý nghĩa |
|---|---|---|
| `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY` | trống | Khóa AI, chỉ máy chủ đọc. Cần ít nhất một |
| `AI_FREE_ACCOUNTS` | trống | **Bắt buộc với Gemini và Groq.** Xác nhận tài khoản không bật thanh toán, ví dụ `gemini,groq` |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL` | trống | Dùng model chạy trên máy của bạn |
| `AI_ROUTES`, `AI_CHAT_ROUTES` | xem docs | Thứ tự ưu tiên, dạng `nhà-cung-cấp:model,…` |
| `AI_EXTRA_FREE_MODELS` | trống | Thêm model miễn phí mới của Gemini hoặc Groq |
| `AI_CHAT_PRIVATE_ONLY` | tắt | `1`: hỏi đáp không bao giờ dùng nơi có thể lấy dữ liệu để huấn luyện |
| `AI_CACHE` | bộ nhớ | `firestore`: lưu bài luận dùng chung và hàng đợi trong Firebase |
| `OPERATOR_EMAILS` | trống | Email Google được vào `/quan-ly`. Có giá trị thì bài luận đi qua hàng đợi |
| `MCP_SECRET` | trống | Chuỗi ngẫu nhiên từ 32 ký tự, bật kết nối cho ứng dụng Claude và ChatGPT |
| `FIREBASE_SERVICE_ACCOUNT` | trống | JSON tài khoản dịch vụ cho cache. Trên Cloud Run không cần |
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
| `npm test` | An sao (264 lá số chụp từ bản cũ), API, gateway AI, giới hạn lượt, xác thực |
| `npm run benchmark:ai` | Chất lượng model miễn phí (cần khóa API thật) |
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
server/queue/    Hàng đợi luận giải và kết nối MCP
server/ai/       Gateway nhiều nhà cung cấp AI
server/          API, xác thực, giới hạn lượt, phục vụ bản build
docs/            Quy tắc Tử Vi đang dùng và các điểm cần xác minh
```
