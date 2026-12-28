# Báo cáo Nghiên cứu & Đối chiếu Mã nguồn Mở (External Repository Research)

Tài liệu này tổng hợp kết quả kiểm toán mã nguồn, giấy phép (license), chất lượng thuật toán, độ phủ kiểm thử và quyết định tích hợp đối với 9 repository tham chiếu phục vụ hệ thống **AstroTuVi v2.1**.

Nguyên tắc xuyên suốt:
- **Không nhồi nhét dependency vào runtime production**: Chỉ bổ sung gói kiểm thử/đối chiếu vào `devDependencies`.
- **Không sao chép nguyên dự án ngoài, không gọi dịch vụ bên thứ ba khi xử lý cục bộ được**.
- **Không mặc định số đông là đúng**: Mọi sai lệch giữa các thư viện đều được truy nguyên về múi giờ lịch pháp (UTC+7 Việt Nam vs UTC+8 Trung Quốc), lỗi nhập bảng trong phần mềm cũ, hoặc dị bản giữa các trường phái Tử Vi (Nam phái Vân Đằng Thái Thứ Lang vs Bắc phái / Trung Châu phái).

---

## 1. Bảng tổng hợp đánh giá 9 Repository

| # | Repository | Ngôn ngữ / Stack | License | Chất lượng thuật toán & Kiến trúc | Test Coverage | Tương thích & Quyết định tích hợp |
|---|---|---|---|---|---|---|
| 1 | [`x-haose/x-ziwei`](https://github.com/x-haose/x-ziwei) | Rust (`x-iztro`, MCP Streamable HTTP + stdio + REST `/v1/*`) | **MIT** (mã nguồn mở thương mại tự do, trừ logo/nhãn hiệu riêng) | **Xuất sắc về kiến trúc**: Tách bạch 3 tầng minh bạch — (1) *Chart Facts* (tính toán thuần túy, không lưu PII), (2) *Open JSON Knowledge Pack* (`stars`, `palaces`, `patterns`, `topics`), (3) *MCP Tools + Markdown `SKILL.md`* hướng dẫn LLM phân biệt dữ kiện và luận giải. | Cao (kiểm thử khớp từng trường với `iztro` và JSON Schema cho MCP contract). | **Học tập & áp dụng kiến trúc 3 tầng gốc sang TypeScript** trong AstroTuVi (`src/core` + `src/core/knowledge` + `server/mcp` + `docs/skills/astrotuvi-interpretation/SKILL.md` + `/api/v1/*`). Không nhúng binary Rust để giữ gọn nhẹ trên Node.js/Vercel. |
| 2 | [`xzkcz/iztro-mcp-server`](https://github.com/xzkcz/iztro-mcp-server) / `ziwei-iztro-mcp` | TypeScript (`@modelcontextprotocol/sdk` + `iztro`) | **MIT** | Bọc `iztro` thành bộ MCP tools (`generate_astrolabe_by_solar`, `get_horoscope_analysis`, `get_palace_info`, nhận diện cách cục) và MCP resources. Một số nhánh phụ thuộc API bản đồ bên ngoài cho giờ mặt trời thật. | Trung bình – Khá. | **Tham khảo thiết kế giao diện MCP Tools & Resources**, chuẩn hóa thành 8 tools + 6 resources + 2 prompts tiếng Việt cho Nam phái. Loại bỏ hoàn toàn sự phụ thuộc vào API geocoding bên ngoài. |
| 3 | [`SylarLong/iztro`](https://github.com/SylarLong/iztro) | TypeScript / JavaScript (`v2.7.1`) | **MIT** | **Rất cao cho Bắc phái & Trung Châu phái**: Hỗ trợ cấu hình `algorithm: 'default' \| 'zhongzhou'`, `fixLeap` (chia tháng nhuận sau ngày 15), `yearDivide` (Tết vs Lập Xuân), và `mutagens` (tùy biến Tứ Hóa). Dùng lịch âm Trung Quốc (UTC+8). | **Rất cao** (Vitest phủ rộng an sao, Tứ Hóa, đại hạn, lưu niên, đa ngôn ngữ). | **Tích hợp vào `devDependencies`** làm **Engine tham chiếu độc lập #1** cho bộ Differential Testing ≥ 10.000 lá số. Không đưa vào bundle trình duyệt (`dist/`). |
| 4 | [`doanguyen/lasotuvi`](https://github.com/doanguyen/lasotuvi) | Python (`AmDuong.py`, `DiaBan.py`, `Sao.py`, `Lich_HND.py`) | **MIT** | Thư viện mã nguồn mở tiếng Việt kinh điển dựa trên *Tử Vi Đẩu Số Tân Biên* (Vân Đằng Thái Thứ Lang) và thuật toán lịch Hồ Ngọc Đức (UTC+7). Công thức rõ ràng, dễ kiểm chứng toán học. | Trung bình (`pytest` cơ bản). | **Dùng làm chuẩn tham chiếu Nam phái độc lập #2** (`tests/oracles/namPhaiReference.ts` viết sạch từ công thức gốc không chia sẻ mã với `tuvi-neo`) để kiểm toán chéo toàn bộ 111 sao. |
| 5 | [`implicit-invocation/tuvi-neo`](https://github.com/implicit-invocation/tuvi-neo) | TypeScript (`1.0.7`, đóng gói kèm `@dqcai/vn-lunar`) | **MIT** | Cổng chuyển (port) từ mã C# cũ sang TypeScript (README tự ghi nhận >90% sinh bởi AI). Phần lõi 14 chính tinh (150/150 cặp Cục–Ngày) và Định Cục (120/120 cặp Can–Mệnh) chính xác tuyệt đối, **nhưng có 5 lỗi cụ thể** ở phần đóng gói/bảng tra phụ tinh (xem Mục 2). | Thấp trong bản phân phối npm. | **Giữ làm thư viện nền trong `src/core/chart.ts` nhưng bọc lớp hiệu chỉnh & kiểm chứng nghiêm ngặt**: Đã vá/ghi đè toàn bộ 5 lỗi phát hiện được mà không cần viết lại toàn bộ hệ thống. |
| 6 | [`zeforc/lichta`](https://github.com/zeforc/lichta) (`@lichta/core`) | TypeScript (monorepo, 0 dependency ở `@lichta/core`) | **MIT** | Thư viện đổi lịch Dương ↔ Âm Việt Nam (UTC+7), Can Chi, Tiết Khí viết thuần TypeScript hiện đại. | Khá – Cao. | Tham chiếu thuật toán lịch Việt Nam & Tiết Khí; đối chiếu chéo cùng bộ tính thiên văn Jean Meeus / Hồ Ngọc Đức UTC+7 độc lập (`tests/oracles/astronomicalVnLunar.ts`) trên toàn bộ **73.414 ngày** (`1900–2100`). |
| 7 | [`FelixTNG/vn-lunar-calendar`](https://github.com/FelixTNG/vn-lunar-calendar) | Rust core + C ABI / Python / JS-WASM | Mã nguồn mở trên GitHub (*"Clone to use — not on npm/crates.io/PyPI"*) | Tính toán lịch âm Việt Nam UTC+7 và tiết khí bằng Rust hiệu năng cao. | Khá (trong repo Rust). | **Không tích hợp làm dependency** vì không phát hành trên npm và đòi hỏi chuỗi công cụ Rust/`wasm-pack`, gây phức tạp hóa bản build Node/Vercel không cần thiết khi `@dqcai/vn-lunar` đã khớp 100% giai đoạn `1800–2198`. |
| 8 | [`dubzzz/fast-check`](https://github.com/dubzzz/fast-check) | TypeScript | **MIT** | Khung kiểm thử dựa trên thuộc tính (Property-Based Testing) tiêu chuẩn công nghiệp cho TypeScript, hỗ trợ shrinking và seed tái lập kết quả. | Rất cao. | **Tích hợp vào `devDependencies`** để sinh tự động ≥ 10.000 trường hợp sinh (bao gồm oversampling tháng nhuận, giờ Tý, giao thừa, Lập Xuân, năm nhuận dương lịch). |
| 9 | [`modelcontextprotocol/inspector`](https://github.com/modelcontextprotocol/inspector) | TypeScript (`@modelcontextprotocol/inspector`) | **MIT** | Công cụ kiểm thử chính thức của đội ngũ Model Context Protocol, hỗ trợ chế độ `--cli` không tương tác để kiểm tra JSON-RPC `tools/list`, `tools/call`, `resources/list`, `resources/read`, `prompts/list`. | Cao (chính chủ MCP). | **Tích hợp vào `devDependencies`** để kiểm thử thực tế AstroTuVi MCP Server qua dòng lệnh. |

---

## 2. Kết quả Kiểm toán Độc lập `tuvi-neo` (1.0.7) & `@dqcai/vn-lunar` (1.0.1)

### 2.1. Kiểm toán lịch Âm – Dương `@dqcai/vn-lunar`
1. **Giai đoạn `1800–2198` (Bảng `TK19`–`TK22`)**: Kiểm tra tự nhất quán bit-packing và đối chiếu công thức thiên văn Jean Meeus / Hồ Ngọc Đức tại kinh tuyến Hà Nội (**UTC+7**) cho thấy **0 lỗi** trên toàn bộ miền năm hỗ trợ của AstroTuVi (`1900–2100`, gồm 73.414 ngày dương lịch). Xử lý chính xác các mốc lịch sử lệch múi giờ giữa Việt Nam (UTC+7) và Trung Quốc (UTC+8), điển hình như Tết Ất Sửu `21/01/1985` (Việt Nam) so với `20/02/1985` (Trung Quốc, do điểm Sóc rơi vào đêm 20/01 theo UTC+7 nhưng sang ngày 21/01 theo UTC+8).
2. **Giai đoạn `1200–1799` (Bảng `TK13`–`TK18`)**: Phát hiện **225 mục bị mất chữ số hex cuối** trong quá trình tác giả thư viện chuyển mã sang TypeScript (ví dụ `0x48ab6` thiếu 1 nibble). `src/core/lunar.ts` đã được gia cố chặn cứng mọi năm `< 1800` hoặc `> 2199` bằng `ChartError`.
3. **Lỗi `LunarCalendar.fromLunar(d, m, y, true)`**: Phương thức tĩnh trong `@dqcai/vn-lunar` bỏ quên tham số `leap` khi gọi hàm đổi sang dương lịch. `src/core/lunar.ts` của AstroTuVi gọi trực tiếp `getSolarDate(day, month, year, leap)` kèm bước đổi ngược kiểm chứng hai chiều (`toLunar`), nên hoàn toàn an toàn.

### 2.2. Năm lỗi kỹ thuật phát hiện trong `tuvi-neo` và cách xử lý trong AstroTuVi
1. **Sai vị trí Lưu Niên Văn Tinh (`Văn Tinh`, `id = 106`) ở tuổi Nhâm** *(Mới phát hiện & đã sửa trong v2.1.0)*:
   - Mảng cứng trong `tuvi-neo` (`lnVanTinh()`): `[6, 7, 9, 10, 9, 10, 12, 1, 10, 4]` gán tuổi Nhâm (`tcNam = 9`) vào cung `10` (**Dậu** — trùng với Đinh/Kỷ).
   - Truy nguyên công thức kinh điển (*Tử Vi Đẩu Số Tân Biên* — Vân Đằng Thái Thứ Lang, Cụ Thiên Lương, `lasotuvi`, `iztro`): Lưu Niên Văn Tinh khởi từ vị trí Lộc Tồn đếm thuận 3 cung (*"Giáp Tỵ Ất Ngọ Bính Mậu Thân, Đinh Kỷ tại Dậu Canh Hợi tầm, Tân Tý **Nhâm Dần** Quý cư Mão"*). Tuổi Nhâm có Lộc Tồn tại Hợi (`12`) → đếm thuận 3 cung bắt buộc là **Dần (`3`)**. Lỗi trong `tuvi-neo` là lỗi nhầm chữ *Dần → Dậu* từ phần mềm C# cũ.
2. **Sai độ sáng sao Đà La (`id = 51`) tại cung Tỵ ở tuổi Đinh, Kỷ** *(Mới phát hiện & đã sửa trong v2.1.0)*:
   - Trong `CS_DATA` của `tuvi-neo`, Đà La có `dac: "5b286a", ham: "134579bc"` (ký tự `5` và `b` xuất hiện ở cả Đắc lẫn Hãm, đồng thời thừa `"6a"` là Tỵ và Dậu trong chuỗi `dac`).
   - Hệ quả: Ở tuổi Đinh và Kỷ (Lộc Tồn tại Ngọ, Đà La lùi 1 cung về **Tỵ**), `tuvi-neo` gán Đà La là **Đắc địa (`Đ`)**, trong khi theo *Tử Vi Đẩu Số Tân Biên* và mọi tài liệu Nam/Bắc phái, Kình – Đà chỉ Đắc địa tại **Tứ Mộ (Thìn, Tuất, Sửu, Mùi = `"5b28"`)** và **Hãm địa (`H`)** tại Tứ Sinh (Dần, Thân, Tỵ, Hợi).
3. **Sai Thiên Can 12 cung (`CanCung = (tcNam + i) % 10`)**: Đã được AstroTuVi bỏ qua và tính độc lập bằng phép **Ngũ Hổ Độn** khởi từ cung Dần trong `src/core/canChi.ts` (`palaceStem`).
4. **Trường `TieuHan` trong JSON formatter chỉ in địa chi cố định của cung**: Đã được AstroTuVi trích trực tiếp từ sao loại `'V'` trong `laso.getRawData().cungSaos`.
5. **Vòng lặp `daiVan()` trong `tuvi-neo` chỉ tính 10 cung thay vì 12 cung**: Đã được AstroTuVi tính độc lập đủ 12 cung trong `src/core/chart.ts` (`daiVanStarts`).

---

## 3. Phân biệt Lỗi Tính toán với Khác biệt Trường phái

Khi đối chiếu **AstroTuVi / `lasotuvi` (Nam phái Việt Nam)** với **`iztro` (Bắc phái / Trung Châu phái)**:

| Hạng mục | AstroTuVi (Mặc định: Nam phái Thái Thứ Lang) | Trường phái khác (`iztro` / Bắc phái / Trung Châu) | Phân loại |
|---|---|---|---|
| Múi giờ lịch Âm | **UTC+7** (Việt Nam) | **UTC+8** (Trung Quốc) | Khác biệt lịch pháp quốc gia (không phải lỗi) |
| Giờ Tý muộn (`23:00–23:59`) | Giữ nguyên ngày dương lịch nhập vào (`lateZi: 'same_day'`) | Sang ngày hôm sau (`lateZi: 'next_day'`) | Quy ước trường phái — hỗ trợ cấu hình qua `ChartRuleOptions` |
| Tháng nhuận âm lịch | Giữ số tháng như tháng chính (`leapMonthPolicy: 'keep_month'`) | Sau ngày 15 tính sang tháng kế (`leapMonthPolicy: 'split_15'` / `fixLeap`) | Quy ước trường phái — hỗ trợ cấu hình qua `ChartRuleOptions` |
| Tứ Hóa can **Canh** | Thái Dương · Vũ Khúc · **Thái Âm** · **Thiên Đồng** | Trung Châu: Nhật · Vũ · **Thiên Đồng** · **Thái Âm** (hoặc Thiên Tướng) | Khác biệt trường phái |
| Tứ Hóa can **Nhâm** | Thiên Lương · Tử Vi · **Tả Phù** · Vũ Khúc | Một số nhánh Bắc phái dùng **Thiên Phủ** thay Tả Phù | Khác biệt trường phái |
| Khôi – Việt can **Canh** | Bản mệnh: **Ngọ / Dần** (*Canh Tân phùng mã hổ*); Sao lưu: **Sửu / Mùi** (*Giáp Mậu Canh ngưu dương*) | Bắc phái thống nhất **Sửu / Mùi** | Quy ước trường phái — hỗ trợ thống nhất qua `ChartRuleOptions.khoiVietCanh` |
| Hỏa Tinh – Linh Tinh | Đi thuận/nghịch theo Âm Dương Nam Nữ (`dnan`) từ cung khởi | Một số nhánh Bắc phái luôn đếm thuận theo giờ sinh | Khác biệt trường phái |
| Vòng Tràng Sinh | Dương Nam, Âm Nữ đi thuận; Âm Nam, Dương Nữ đi nghịch | Một số phái tính Thủy–Thổ đồng cung hoặc nữ đi thuận | Khác biệt trường phái |
| Sao Lưu Hà (Đinh, Mậu, Canh, Tân) | `tuvi-neo` / phần mềm Việt cũ: Đinh→Thìn, Mậu→Tỵ, Canh→Thân, Tân→Mão | Bản in *Tân Biên*: Đinh→Thân, Mậu→Tý/Tỵ, Canh→Mão, Tân→Thìn | Dị bản sách / phần mềm — ghi nhận rõ trong `TUVI_RULESET`, chưa tự ý đổi mặc định |
| Lưu Niên Văn Tinh can **Nhâm** | Sửa từ Dậu → **Dần** (`Lộc Tồn + 3`) | Cả Nam phái lẫn Bắc phái đều an tại **Dần** | **Lỗi nhập liệu của `tuvi-neo` — ĐÃ SỬA** |
| Độ sáng Đà La tại **Tỵ** | Sửa từ Đắc (`Đ`) → **Hãm (`H`)** | Cả Nam phái lẫn Bắc phái đều chỉ Đắc tại Tứ Mộ | **Lỗi dữ liệu của `tuvi-neo` — ĐÃ SỬA** |
