# Hàng đợi luận giải qua ứng dụng AI của bạn

Khách bấm "Tạo bài luận", máy chủ dựng prompt từ lá số và xếp vào hàng đợi. Bạn xử lý bằng tài khoản Claude, ChatGPT hoặc Gemini của mình. Bài đạt kiểm tra được lưu vào Firebase và hiện trên trang của khách. Khách không cần tài khoản AI và không thấy thông tin đăng nhập của bạn.

## Hai cách xử lý

| Cách | Bạn làm gì | Dùng được với |
|---|---|---|
| **Kết nối MCP** | Mở ứng dụng, dán một câu lệnh. Ứng dụng tự lấy từng yêu cầu, viết và nộp | Claude (mọi gói). ChatGPT bản web, tùy gói |
| **Thủ công** | Ở `/quan-ly`: sao chép prompt, dán vào ứng dụng, dán bài trả lời về | Mọi ứng dụng, gồm Gemini |

Không có cách nào chạy tự động hoàn toàn khi bạn không mở ứng dụng. Lý do ở mục [Vì sao không tự động hoàn toàn](#vì-sao-không-tự-động-hoàn-toàn).

## Bật

1. Đặt biến môi trường trên máy chủ:
   ```bash
   OPERATOR_EMAILS=email-google-cua-ban
   MCP_SECRET=...        # openssl rand -hex 32
   AI_CACHE=firestore    # để hàng đợi không mất khi máy chủ khởi động lại
   ```
2. Máy chủ cần quyền *Cloud Datastore User*, như phần cache trong [AI-GATEWAY.md](AI-GATEWAY.md#cache-trong-firebase). Triển khai `firestore.rules`.
3. Mở `/quan-ly`, đăng nhập bằng email trên, sao chép địa chỉ cho Claude hoặc ChatGPT và thêm vào ứng dụng:
   - **Claude:** [Connectors](https://claude.ai/customize/connectors), *Add custom connector*, dán địa chỉ, chọn *No sign-in* nếu được hỏi. [Hướng dẫn](https://claude.com/docs/connectors/custom/remote-mcp).
   - **ChatGPT:** [Plugins](https://chatgpt.com/plugins) trên web, thêm custom MCP server, chọn không đăng nhập. Tài liệu của OpenAI chưa thống nhất gói cá nhân nào được dùng công cụ ghi; nếu không nộp được bài thì dùng cách thủ công.
4. Khi có yêu cầu, bấm **Sao chép câu lệnh** ở `/quan-ly` rồi dán vào ứng dụng. Ứng dụng có thể hỏi xác nhận trước khi nộp bài.

Không đặt `OPERATOR_EMAILS` thì trang chạy như cũ bằng [gateway API miễn phí](AI-GATEWAY.md). Ô hỏi đáp luôn dùng gateway, vì khách cần câu trả lời ngay.

## Phân việc

- Ứng dụng mặc định nhận yêu cầu trước. Quá thời gian đặt ở `/quan-ly` (mặc định 30 phút) mà chưa ai nhận thì ứng dụng kế tiếp cũng thấy yêu cầu đó.
- Ứng dụng nhận rồi bỏ dở 20 phút thì yêu cầu trở lại hàng đợi.
- Có thể bật **API miễn phí** làm chặng cuối. Nó chạy khi khách đang mở trang chờ, vì máy chủ không có tiến trình nền.
- Nút "Viết thủ công" lấy yêu cầu cho bất kỳ ứng dụng nào mà không cần chờ lượt.

## Trạng thái

| Trạng thái | Nghĩa |
|---|---|
| Đang chờ | Chưa ứng dụng nào nhận |
| Đang viết | Đã giao cho một ứng dụng |
| Chờ duyệt | Hơn 40% căn cứ sai, không có căn cứ, hoặc bạn bật "Duyệt mọi bài" |
| Đã gửi khách | Bài lưu trong `aiJobs`, và trong `aiCache` nếu không có vấn đề |
| Đã hủy | Khách thấy thông báo và có thể tạo lại |

Bài rỗng hoặc không phải tiếng Việt bị trả lại ngay cho ứng dụng kèm lý do.

Trang của khách hỏi máy chủ mỗi 15 giây khi đang mở. Mã yêu cầu nằm trong trình duyệt của khách, nên họ có thể đóng trang và quay lại sau trên cùng trình duyệt. Trang không gửi email hay thông báo cho khách hoặc cho bạn.

## Dữ liệu và bảo mật

- Ứng dụng AI chỉ nhận dữ kiện lá số đã ẩn danh. Prompt không chứa chữ do khách tự gõ.
- `aiJobs` giữ ngày giờ sinh tới khi xong hoặc hủy, rồi xóa. Trình duyệt không đọc được `aiJobs` và `aiSettings`. Nên tạo TTL policy cho `expireAt` của `aiJobs` (30 ngày).
- Mỗi địa chỉ MCP chứa một mã bí mật. Ai có địa chỉ đều lấy được yêu cầu và nộp được bài. Nếu lộ, đổi `MCP_SECRET` rồi thêm lại địa chỉ mới.
- ChatGPT, Claude và Gemini bản cá nhân có thể dùng nội dung để cải thiện sản phẩm. Hãy tắt mục đó trong cài đặt của từng ứng dụng.

## Vì sao không tự động hoàn toàn

Tra ngày 26/12/2026.

| Dịch vụ | Điều khoản |
|---|---|
| Claude | [Không cho](https://code.claude.com/docs/en/legal-and-compliance) nhà phát triển chuyển yêu cầu của người dùng họ qua tài khoản Free, Pro, Max. [Điều khoản cá nhân](https://www.anthropic.com/legal/consumer-terms) cấm truy cập bằng bot hay script, trừ API key hoặc nơi được cho phép rõ |
| ChatGPT | [Điều khoản](https://openai.com/policies/row-terms-of-use/) cấm lấy kết quả tự động bằng chương trình và cấm cho người khác dùng tài khoản. OpenAI [khuyên dùng API key](https://learn.chatgpt.com/docs/auth/ci-cd-auth) cho tự động hóa |
| Gemini | Dùng đăng nhập của Gemini CLI trong phần mềm khác là [vi phạm và có thể bị khóa tài khoản](https://geminicli.com/docs/resources/faq/). Kết nối riêng trong ứng dụng Gemini [chỉ có ở Mỹ, tiếng Anh](https://support.google.com/gemini/answer/17209137) |

Vì vậy dự án không dùng thư viện điều khiển trình duyệt, cookie phiên hay token đăng nhập. MCP là cách mở rộng chính thức của Claude và ChatGPT, và bạn là người ra lệnh từng lượt.

**Rủi ro còn lại:** không dịch vụ nào nói rõ rằng gói cá nhân được dùng để viết bài cho khách của một trang web, kể cả khi bạn tự thao tác. Điều khoản của Claude về "chuyển yêu cầu thay cho người dùng" có thể bị hiểu là áp dụng cho trường hợp này. Đừng đặt lịch cho ứng dụng tự chạy, và nếu trang có thu phí hoặc đông khách, hãy hỏi nhà cung cấp hoặc chuyển sang API.

## Mã nguồn

- `server/queue/queue.ts`: vòng đời yêu cầu. `clients.ts`: danh sách ứng dụng và thứ tự. `mcp.ts`: ba công cụ `next_request`, `submit_reading`, `queue_status`, dùng [SDK MCP chính thức](https://github.com/modelcontextprotocol/typescript-sdk).
- `server/firestore.ts`: đọc ghi Firestore từ máy chủ, dùng chung với cache.
- `src/pages/QueuePage.tsx`: trang quản lý.

## Vì sao không dùng CLIProxyAPI, browser-ai-bridge, auto-chat hay LiteLLM

Đã đánh giá ngày 2026-12-26.

- **CLIProxyAPI, EasyCLIProxyAPI**: biến phiên đăng nhập Claude, Codex, Gemini CLI thành API. Anthropic và Google cấm phần mềm khác dùng các phiên này để phục vụ người dùng, và có thể khóa tài khoản.
- **browser-ai-bridge, auto-chat**: tự gõ và lấy câu trả lời trên trang ChatGPT, Gemini. Điều khoản OpenAI cấm lấy nội dung tự động, và công cụ hỏng mỗi khi trang đổi giao diện.
- **LiteLLM**: hợp lệ vì dùng khóa API, nhưng cần thêm máy chủ Python và PostgreSQL. Nên xét lại khi cần khóa ảo, ngân sách theo khách hoặc nhiều ứng dụng dùng chung.
