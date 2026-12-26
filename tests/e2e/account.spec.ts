import { Client, StreamableHTTPClientTransport } from '@modelcontextprotocol/client';
import { expect, test, type Page } from '@playwright/test';
import { mcpPath } from '../../server/queue/mcp';

const signIn = async (page: Page, sub: string) => {
  await page.waitForFunction(() => 'emulatorSignIn' in window);
  await page.evaluate((s) => (window as unknown as { emulatorSignIn: (s: string) => Promise<unknown> }).emulatorSignIn(s), sub);
};

test('hồ sơ khách chuyển vào tài khoản, mở được ở thiết bị khác, người khác không thấy', async ({ page, browser, baseURL }) => {
  const sub = `an${Date.now()}`;
  await page.goto('/');
  await page.getByLabel(/Tên hồ sơ/).fill('Của An');
  await page.getByPlaceholder('Ngày', { exact: true }).fill('15');
  await page.getByPlaceholder('Tháng', { exact: true }).fill('05');
  await page.getByPlaceholder('Năm', { exact: true }).fill('1990');
  await page.getByLabel('Giờ sinh', { exact: true }).selectOption('ty_snake');
  await page.locator('form').getByText('Nữ', { exact: true }).click();
  await page.getByRole('button', { name: 'Lập lá số' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Của An' })).toBeVisible();

  await page.goto('/ho-so');
  await signIn(page, sub);
  await expect(page.getByText(`Đang đăng nhập: ${sub}@example.com`)).toBeVisible();
  await page.getByRole('button', { name: 'Chuyển vào tài khoản' }).click();
  await expect(page.getByText('Đã chuyển 1 hồ sơ vào tài khoản.')).toBeVisible();
  await page.getByRole('link', { name: /Của An/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Của An' })).toBeVisible();
  const url = page.url();

  const other = await (await browser.newContext({ baseURL })).newPage();
  await other.goto('/ho-so');
  await signIn(other, sub);
  await expect(other.getByRole('link', { name: /Của An/ })).toBeVisible();
  await other.getByRole('button', { name: /Sửa hồ sơ/ }).click();
  await other.getByRole('dialog').getByLabel(/Tên hồ sơ/).fill('Đổi tên');
  await other.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(other.getByRole('link', { name: /Đổi tên/ })).toBeVisible();

  const stranger = await (await browser.newContext({ baseURL })).newPage();
  await stranger.goto(url);
  await expect(stranger.getByRole('heading', { name: 'Không tìm thấy lá số' })).toBeVisible();
  await signIn(stranger, `binh${Date.now()}`);
  await expect(stranger.getByText('không thuộc tài khoản của bạn')).toBeVisible();

  await page.goto('/ho-so');
  await expect(page.getByRole('link', { name: /Đổi tên/ })).toBeVisible();
  await page.getByRole('button', { name: 'Xóa hồ sơ Đổi tên' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xóa hồ sơ' }).click();
  await expect(page.getByRole('heading', { name: 'Chưa có lá số nào' })).toBeVisible();
  await other.reload();
  await expect(other.getByRole('heading', { name: 'Chưa có lá số nào' })).toBeVisible();

  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page.getByText('Hồ sơ đang lưu trên trình duyệt này.')).toBeVisible();
});

const GOOD = 'Cung Mệnh có Thiên Cơ, thường được hiểu là người hay suy nghĩ và thích tìm hiểu [[Thiên Cơ|Mệnh]].';

test('hàng đợi: khách chờ, Claude nộp qua MCP, chủ trang viết thủ công và duyệt bài đáng ngờ', async ({ page, browser, baseURL }) => {
  test.setTimeout(60_000);
  const customer = page;
  await customer.goto('/la-so/mau/luan-giai/tong-luan');
  await customer.getByRole('button', { name: 'Tạo bài luận' }).click();
  await expect(customer.getByText(/Yêu cầu đã vào hàng đợi|Đang chờ tới lượt/)).toBeVisible();
  await customer.reload();
  await expect(customer.getByText(/Yêu cầu đã vào hàng đợi|Đang chờ tới lượt/)).toBeVisible();

  // Claude nối vào đúng địa chỉ mà trang quản lý đưa ra.
  const claude = new Client({ name: 'claude-thu', version: '1' });
  await claude.connect(new StreamableHTTPClientTransport(new URL(baseURL + mcpPath('bi-mat-thu-nghiem-dai-hon-32-ky-tu', 'claude'))));
  const taken = await claude.callTool({ name: 'next_request', arguments: {} });
  const request_id = /request_id: (\w+)/.exec((taken.content as { text: string }[])[0].text)![1];
  await customer.reload();
  await expect(customer.getByText('Bài luận của bạn đang được viết.')).toBeVisible();
  await claude.callTool({ name: 'submit_reading', arguments: { request_id, text: GOOD } });
  await claude.close();
  await customer.reload();
  await expect(customer.getByText('Diễn giải của AI')).toBeVisible();
  await expect(customer.getByText(/Tạo ngày .* bằng Claude/)).toBeVisible();

  // Bài thứ hai đi đường thủ công.
  await customer.goto('/la-so/mau/luan-giai/cung/suu');
  await customer.getByRole('button', { name: 'Tạo bài luận' }).click();
  await expect(customer.getByText(/Yêu cầu đã vào hàng đợi/)).toBeVisible();

  const context = await browser.newContext({ baseURL, permissions: ['clipboard-read', 'clipboard-write'] });
  const stranger = await (await browser.newContext({ baseURL })).newPage();
  await stranger.goto('/quan-ly');
  await signIn(stranger, 'nguoila');
  await expect(stranger.getByText('Tài khoản này không có quyền quản lý.')).toBeVisible();

  const owner = await context.newPage();
  await owner.goto('/quan-ly');
  await signIn(owner, 'chutrang');
  await expect(owner.getByText('1 yêu cầu cần viết, 0 bài chờ duyệt.')).toBeVisible();
  await owner.getByRole('button', { name: 'Viết thủ công' }).click();
  const dialog = owner.getByRole('dialog');
  await dialog.getByLabel('1. Chọn ứng dụng').selectOption('gemini');
  await dialog.getByRole('button', { name: 'Sao chép prompt' }).click();
  await expect(dialog.getByLabel('Prompt')).toHaveValue(/LÁ SỐ/);
  expect(await owner.evaluate(() => navigator.clipboard.readText())).toContain('===== YÊU CẦU =====');
  await dialog.getByLabel('3. Dán bài trả lời').fill('too short');
  await dialog.getByRole('button', { name: 'Nộp bài' }).click();
  await expect(dialog.getByText('quá ngắn hoặc rỗng')).toBeVisible();
  await dialog.getByLabel('3. Dán bài trả lời').fill(`${GOOD} [[Tử Vi|Mệnh]] [[Thái Dương|Mệnh]]`);
  await dialog.getByRole('button', { name: 'Nộp bài' }).click();
  await expect(owner.getByText('0 yêu cầu cần viết, 1 bài chờ duyệt.')).toBeVisible();
  await customer.reload();
  await expect(customer.getByText('đang được kiểm tra lần cuối')).toBeVisible();
  if (process.env.SHOTS) await owner.screenshot({ path: `${process.env.SHOTS}/quan-ly.png`, fullPage: true });

  await owner.getByRole('button', { name: 'Xem và duyệt' }).click();
  if (process.env.SHOTS) await owner.screenshot({ path: `${process.env.SHOTS}/duyet.png` });
  await owner.getByLabel('Bài viết').fill(GOOD);
  await owner.getByRole('button', { name: 'Duyệt và gửi khách' }).click();
  await expect(owner.getByText('Đã gửi khách, Gemini')).toBeVisible();
  await owner.getByLabel('Ứng dụng mặc định').selectOption('chatgpt');
  await owner.getByRole('button', { name: 'Lưu cài đặt' }).click();
  await expect(owner.getByText('Đã lưu cài đặt.')).toBeVisible();
  await owner.reload();
  await expect(owner.getByLabel('Ứng dụng mặc định')).toHaveValue('chatgpt');

  await customer.reload();
  await expect(customer.getByText(/bằng Gemini/)).toBeVisible();
});
