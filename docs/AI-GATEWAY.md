# AI Gateway

Mọi bài luận và câu hỏi đáp đi qua `server/ai/gateway.ts`. Gateway thử lần lượt các model miễn phí theo thứ tự cấu hình. Lập lá số, Đại Vận, sao lưu, Tứ Hóa và ngũ hành tính hoàn toàn bằng code trong trình duyệt, không gọi máy chủ hay AI.

## Bật dịch vụ

1. Lấy khóa ở [Google AI Studio](https://aistudio.google.com/apikey), [Groq](https://console.groq.com/keys), [OpenRouter](https://openrouter.ai/settings/keys). Có một nơi là chạy được.
2. Với Gemini và Groq, dùng dự án **không bật thanh toán**, rồi đặt `AI_FREE_ACCOUNTS=gemini,groq`. Khóa API không cho biết tài khoản có bật thanh toán hay không, nên thiếu xác nhận này thì gateway tắt hai nơi đó.
3. Muốn dùng model `:free` của OpenRouter cho bài luận, bật cho phép máy chủ miễn phí có thể huấn luyện trong [cài đặt riêng tư](https://openrouter.ai/settings/privacy). Không bật thì nơi này có thể trả 404 và gateway tự bỏ qua.

Khi khởi động, máy chủ in thứ tự đang dùng và lý do từng model bị loại.

## Thứ tự mặc định

| Việc | Thứ tự | Lý do |
|---|---|---|
| Bài luận | Gemini 3 Flash Preview, Gemini 3.6 Flash, Gemini 3.5 Flash-Lite, Gemma 4 31B (OpenRouter), Qwen3.8 27B (Groq), Gemini 3.8 Flash, GPT-OSS 120B (Groq), Ollama | Chỉ gửi dữ kiện lá số, nên xếp theo điểm đo và độ sẵn sàng |
| Hỏi đáp | Qwen3.8 27B (Groq), GPT-OSS 120B (Groq), Ollama, Gemma 4 31B, Gemini 3.5 Flash-Lite, 3 Flash Preview, 3.6 Flash, 3.8 Flash | Có chữ người dùng tự gõ, nên ưu tiên nơi không huấn luyện trên dữ liệu, dù điểm viết thấp hơn |

Gemma chưa được đo, nên vị trí của nó là ước lượng. Đổi thứ tự bằng biến môi trường:

```bash
AI_ROUTES=groq:qwen/qwen3.8-27b,gemini:gemini-3.8-flash
AI_CHAT_ROUTES=ollama:qwen3.8:27b,groq:qwen/qwen3.8-27b
```

## Kết quả đo ngày 26/12/2026

Đo bằng khóa miễn phí thật, một buổi tối, trên 3 lá số và 2 loại bài, mỗi bài viết 2 lần.

| Model | Tổng | Tiếng Việt | Khớp dữ liệu | Nhất quán | Tốc độ | Cả bài | Số bài | Lượt dịch vụ lỗi |
|---|---|---|---|---|---|---|---|---|
| Gemini 3 Flash Preview | **87** | 91 | 99 | 52 | 82 | 11,5 giây | 12 | 0/12 |
| Gemini 3.6 Flash | 84 | 89 | 99 | 68 | 53 | 25,1 giây | 7 | 11/19 |
| Gemini 3.5 Flash-Lite | 82 | 72 | 96 | 56 | 100 | 3,5 giây | 12 | 0/12 |
| Qwen3.8 27B (Groq) | 74 | 85 | 71 | 28 | 100 | 3,3 giây | 9 | 0/32 |
| GPT-OSS 120B (Groq) | 73 | 81 | 69 | 34 | 100 | 3,2 giây | 12 | 0/25 |
| Gemini 3.8 Flash | chưa có | | | | | | 0 | 17/17 |

- Mẫu nhỏ, nên chênh lệch vài điểm không có ý nghĩa. Khoảng cách giữa nhóm Gemini và nhóm Groq về khớp dữ liệu thì rõ.
- Điểm Tiếng Việt do Gemini 3.1 Flash-Lite và GPT-OSS 20B chấm. Hai model này cùng họ với một số model được đo, nên có thể thiên vị.
- Gemini 3.8 Flash và 3.6 Flash bị Google báo quá tải (503) hoặc không phản hồi. Vào giờ khác có thể khác.
- Groq giới hạn Qwen ở **1.000 token đầu ra mỗi phút** trên khóa này, nên một tổng luận có thể dùng hết lượt của vài phút. 23/32 lượt gọi Qwen bị báo hết lượt.
- "Khớp dữ liệu" trừ điểm cả khi model đặt tên cung hay tên Cục vào chỗ tên sao. Nó không bắt được mọi câu diễn giải sai.

## Khi nào chuyển nơi khác

| Tình huống | Xử lý |
|---|---|
| Hết lượt (429) | Nghỉ đúng thời gian dịch vụ yêu cầu, không nói thì 1 phút. Hết lượt ngày của OpenRouter thì nghỉ cả nhà cung cấp |
| Lỗi 5xx hoặc mất kết nối | Nghỉ 30 giây, tăng gấp đôi sau mỗi lần lỗi liên tiếp |
| 25 giây không có tín hiệu, hoặc 60 giây chưa ra chữ | Hủy, nghỉ 1 phút, tăng dần |
| Khóa sai, model không tồn tại | Nghỉ 1 giờ, ghi log |
| Bài rỗng, không phải tiếng Việt, lẫn chữ nước ngoài | Bỏ bài, thử nơi khác |
| Bài bị cắt, hoặc hơn 40% căn cứ sai | Thử nơi khác; nếu không còn nơi nào thì vẫn giao và gạch căn cứ sai, nhưng không lưu cache |
| Tất cả đều hỏng | Báo lỗi rõ kèm thời gian nên thử lại. Lá số không bị ảnh hưởng |

Nếu lỗi xảy ra khi đang viết dở, trình duyệt bỏ phần dở và nhận bài mới từ đầu.

## Chặn chi phí

- **OpenRouter:** chỉ nhận model đuôi `:free` hoặc `openrouter/free`, luôn gửi `max_price` bằng 0, và ngừng dùng 24 giờ nếu phản hồi báo có phí.
- **Gemini, Groq:** chỉ nhận model trong danh sách miễn phí ở `server/ai/config.ts` và phải có `AI_FREE_ACCOUNTS`. Model mới thêm bằng `AI_EXTRA_FREE_MODELS`.
- **Ollama:** từ chối model đuôi `cloud` vì chúng chạy trên máy chủ của Ollama.

Giới hạn còn lại: nếu bạn bật thanh toán cho dự án Gemini hoặc Groq **sau khi** đã xác nhận, gateway không thể biết và lượt gọi có thể bị tính tiền.

## Hạn mức và chính sách dữ liệu

Tra ngày 26/12/2026. Các dịch vụ hay đổi hạn mức; số đúng nhất nằm trong trang quản lý tài khoản của bạn.

| Dịch vụ | Hạn mức miễn phí | Dùng dữ liệu để huấn luyện? |
|---|---|---|
| Gemini | Google không công bố số. [Bên thứ ba ghi nhận](https://www.aifreeapi.com/en/posts/google-gemini-api-free-tier) 20 lượt/ngày cho mỗi model Flash, 500 lượt/ngày cho Flash-Lite | **Có.** [Bảng giá](https://aistudio.google.com/docs/pricing) ghi nội dung gói miễn phí được dùng để cải thiện sản phẩm. [Điều khoản](https://ai.google.dev/gemini-api/terms) nói người kiểm duyệt có thể đọc và yêu cầu không gửi thông tin cá nhân, nhạy cảm |
| Groq | [100 lượt và 200.000 token mỗi ngày, 8.000 token mỗi phút](https://console.groq.com/docs/rate-limits) cho mỗi model. Mỗi tổng luận tốn cỡ 5.000 đến 6.500 token, nên thực tế khoảng 30 đến 40 bài/ngày | **Không**, theo [thỏa thuận dịch vụ](https://console.groq.com/docs/legal/services-agreement) mục 4.2. Mặc định [không lưu](https://console.groq.com/docs/your-data), trừ log tối đa 30 ngày để xử lý sự cố hoặc lạm dụng |
| OpenRouter | [50 lượt/ngày](https://openrouter.ai/docs/faq) cho tổng các model miễn phí, 1.000 nếu từng mua từ 10 USD tín dụng | **Tùy máy chủ đứng sau.** Hỏi đáp luôn gửi [`data_collection: deny`](https://openrouter.ai/docs/guides/routing/provider-selection), nên có thể không còn máy chủ miễn phí nào phù hợp và gateway chuyển nơi khác |
| Ollama | Không giới hạn, tùy máy | Không. Dữ liệu ở lại máy của bạn |

Điều khoản Gemini còn yêu cầu dùng gói trả phí nếu phục vụ người dùng ở EEA, Thụy Sĩ và Vương quốc Anh, và người dùng API phải từ 18 tuổi. Nếu mở trang cho các khu vực đó, bỏ Gemini khỏi `AI_ROUTES` và `AI_CHAT_ROUTES`.

## Dữ liệu gửi cho AI

- **Gửi:** năm sinh dạng Can Chi, giới tính âm dương, tuổi, Mệnh, Cục, sao ở 12 cung, năm xem, câu hỏi.
- **Không gửi:** tên hồ sơ, ngày sinh dương lịch và âm lịch, tài khoản, địa chỉ IP.
- **Che trong câu hỏi** (`server/anonymize.ts`): email, liên kết, ngày tháng, dãy từ 9 chữ số, tên đứng sau "tôi tên là…". Họ tên đầy đủ của hồ sơ được che ngay trong trình duyệt.

Đây là giảm nhận dạng, không phải ẩn danh tuyệt đối. Năm sinh và tuổi vẫn suy ra được, và bộ lọc không nhận ra mọi tên riêng hay chuyện riêng trong câu hỏi. Đặt `AI_CHAT_PRIVATE_ONLY=1` để hỏi đáp không bao giờ tới Gemini.

## Cache trong Firebase

`AI_CACHE=firestore` lưu bài luận vào `aiCache/{mã băm}`. Khóa là SHA-256 của toàn bộ prompt đã ẩn danh, nên lá số giống nhau dùng chung bài, và đổi prompt hay quy tắc an sao thì bài cũ tự hết hiệu lực. Tài liệu chỉ có bài viết, tên model và ngày hết hạn (180 ngày). Hỏi đáp không được lưu.

- Máy chủ cần quyền *Cloud Datastore User*. Trên Cloud Run cùng dự án, dùng luôn danh tính của dịch vụ. Nơi khác, đặt `FIREBASE_SERVICE_ACCOUNT` bằng nội dung JSON của tài khoản dịch vụ.
- `firestore.rules` không cho trình duyệt đọc hay ghi `aiCache`.
- Để Firestore tự xóa bài hết hạn, tạo TTL policy cho trường `expireAt` của `aiCache`.
- Firestore lỗi thì gateway vẫn viết bài bình thường và chỉ dùng cache trong bộ nhớ.

Nút "Tạo lại" bỏ qua cache và ghi đè bài mới.

## Benchmark

```bash
npm run benchmark:ai -- --judges gemini:gemini-3.1-flash-lite,groq:openai/gpt-oss-20b
```

Đo mọi model trong `AI_ROUTES` trên 3 lá số (thường, Vô Chính Diệu, Mệnh có Tuần), 2 loại bài, mỗi bài 2 lần: 12 lượt cho mỗi model. Giám khảo chỉ chấm lần viết đầu. Lượt của giám khảo tính thêm vào hạn mức.

| Tiêu chí | Trọng số | Cách đo |
|---|---|---|
| Tiếng Việt | 35% | Model giám khảo chấm tự nhiên, rõ ràng, cụ thể, giọng điệu. Không model nào chấm bài của mình |
| Khớp dữ liệu | 35% | Từng căn cứ, câu kể "sao ở cung", độ sáng và cung Thân được đối chiếu với lá số bằng code |
| Nhất quán | 15% | Mức trùng nhau của các căn cứ giữa hai lần viết |
| Tốc độ | 15% | Thời gian ra chữ đầu và tốc độ viết |

Mỗi bài được lưu ngay vào `samples.json`, nên hết lượt giữa chừng thì chạy lại cùng lệnh để làm tiếp. Kết quả nằm trong `benchmark-results/`: `report.md`, `results.json` và `blind-review.md` (bài đã giấu tên model để bạn tự chấm; đáp án ở `blind-key.json`). Không có giám khảo thì cột Tiếng Việt và Tổng ghi "chưa có".

Điểm của model giám khảo chỉ là tham khảo. Với văn phong, người đọc bản `blind-review.md` đáng tin hơn.

## Thêm nhà cung cấp mới

Dịch vụ kiểu OpenAI: thêm một hàm vào `server/ai/openaiCompatible.ts`, khai báo trong `config.ts` và viết điều kiện miễn phí trong `paidRisk`. Không phải sửa route, prompt hay giao diện.

## Đưa lên Vercel

`vercel.json` gọi `npm run build:vercel`: trang tĩnh lấy từ `dist`, còn `/api` và `/mcp` chạy trong một hàm (`server/vercel.ts`). Máy chủ thường vẫn dùng `npm run build` và `npm start`.

- Khóa API và các biến ở `.env.example` nhập tại Vercel, Settings, Environment Variables, rồi deploy lại. Không đặt `NODE_ENV`, vì khi đó bước cài đặt bỏ qua công cụ build.
- Mỗi lần gọi có thể rơi vào một máy khác nhau, nên cache và hàng đợi chỉ đáng tin khi đặt `AI_CACHE=firestore` cùng `FIREBASE_SERVICE_ACCOUNT`. Giới hạn lượt theo giờ chỉ tính trong từng máy.
- Muốn đăng nhập Google, thêm tên miền Vercel vào Firebase, Authentication, Settings, Authorized domains.

### Proxy cá nhân (`EasyCLIProxyAPI` / `CLIProxyAPI`) + Fallback miễn phí

Nếu muốn ưu tiên dùng gói thuê bao cá nhân (ví dụ Google AI Pro) thông qua `EasyCLIProxyAPI` / `CLIProxyAPI` chạy ở máy nhà và mở qua Cloudflare Tunnel:

- `AI_PROXY_BASE_URL`: địa chỉ công khai của tunnel (tự chuẩn hóa thêm `/v1/chat/completions` nếu chưa có).
- `AI_PROXY_API_KEY`: khóa bí mật (`access.api-keys`) đặt trong CLIProxyAPI. Thiếu biến này gateway sẽ bỏ qua tuyến `proxy` để tránh mở proxy không khóa.
- `AI_PROXY_MODEL`: danh sách model cách nhau bởi dấu phẩy (ví dụ `gemini-2.5-pro,gemini-2.5-flash`).
- `AI_PROXY_TIMEOUT_MS`: giới hạn chờ kết nối ban đầu tính bằng ms (mặc định `8000`). Hết giờ chỉ hủy bước kết nối, không cắt bài đang truyền dần.

Khi đủ biến cấu hình, `proxy` được đặt đầu tiên cho cả bài luận và hỏi đáp. Nếu máy nhà tắt, quá thời gian kết nối hoặc Cloudflare Tunnel trả lỗi `5xx` / `530`, gateway tạm nghỉ toàn bộ tuyến `proxy` và tự chuyển ngay sang các tuyến miễn phí phía sau (Gemini / Groq / OpenRouter).
