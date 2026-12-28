import { expect, test, type Page } from '@playwright/test';

const SIZES = { desktop: { width: 1440, height: 900 }, tablet: { width: 820, height: 1180 }, mobile: { width: 390, height: 844 } };

/** Mọi test đều thất bại nếu trang báo lỗi JavaScript hoặc vi phạm CSP. */
test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => { throw e; });
  page.on('console', (m) => { if (/Content Security Policy/.test(m.text())) throw new Error(m.text()); });
});

async function fillBirth(page: Page, day: string, month: string, year: string, hour = 'thin', gender = 'Nam') {
  await page.getByPlaceholder('Ngày', { exact: true }).fill(day);
  await page.getByPlaceholder('Tháng', { exact: true }).fill(month);
  await page.getByPlaceholder('Năm', { exact: true }).fill(year);
  await page.getByLabel('Giờ sinh', { exact: true }).selectOption(hour);
  await page.locator('form').getByText(gender, { exact: true }).click();
}
async function createProfile(page: Page, name: string, day = '15', month = '05', year = '1990') {
  await page.goto('/');
  await page.getByLabel(/Tên hồ sơ/).fill(name);
  await fillBirth(page, day, month, year);
  await page.getByRole('button', { name: 'Lập lá số' }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
}

test('lập lá số dương lịch, dữ liệu còn sau khi tải lại', async ({ page }) => {
  await createProfile(page, 'An');
  await expect(page.getByText('Cung Mệnh tại Kỷ Sửu')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Cung Mệnh tại Kỷ Sửu')).toBeVisible();
});

test('gõ từng phím ngày tháng năm sinh (2 chữ số, số 0 đầu, Tab 1 chữ số và sửa lại)', async ({ page }) => {
  await page.goto('/');
  const dayInput = page.getByPlaceholder('Ngày', { exact: true });
  const monthInput = page.getByPlaceholder('Tháng', { exact: true });
  const yearInput = page.getByPlaceholder('Năm', { exact: true });

  await dayInput.click();
  await dayInput.pressSequentially('27');
  await expect(dayInput).toHaveValue('27');
  await expect(monthInput).toBeFocused();
  await monthInput.pressSequentially('12');
  await expect(monthInput).toHaveValue('12');
  await expect(yearInput).toBeFocused();
  await yearInput.pressSequentially('2004');
  await expect(yearInput).toHaveValue('2004');
  await expect(page.getByText('Âm lịch: ngày 16 tháng 11 năm 2004')).toBeVisible();

  await dayInput.fill('');
  await monthInput.fill('');
  await yearInput.fill('');
  await dayInput.click();
  await dayInput.pressSequentially('05');
  await expect(dayInput).toHaveValue('05');
  await expect(monthInput).toBeFocused();
  await monthInput.pressSequentially('08');
  await expect(monthInput).toHaveValue('08');
  await expect(yearInput).toBeFocused();
  await yearInput.pressSequentially('2003');
  await expect(yearInput).toHaveValue('2003');

  await dayInput.fill('');
  await monthInput.fill('');
  await yearInput.fill('');
  await dayInput.click();
  await dayInput.pressSequentially('5');
  await page.keyboard.press('Tab');
  await expect(dayInput).toHaveValue('05');
  await monthInput.pressSequentially('3');
  await page.keyboard.press('Tab');
  await expect(monthInput).toHaveValue('03');
  await yearInput.pressSequentially('1995');
  await expect(yearInput).toHaveValue('1995');
});

test('nhập âm lịch cho cùng một lá số; đổi loại lịch giữ nguyên ngày', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Âm lịch' }).click();
  await fillBirth(page, '21', '04', '1990');
  await expect(page.getByText('Dương lịch: 15/05/1990')).toBeVisible();
  await page.getByRole('button', { name: 'Dương lịch' }).click();
  await expect(page.getByPlaceholder('Ngày', { exact: true })).toHaveValue('15');
  await page.getByRole('button', { name: 'Lập lá số' }).click();
  await expect(page.getByText('Cung Mệnh tại Kỷ Sửu')).toBeVisible();
});

test('tháng nhuận âm lịch', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Âm lịch' }).click();
  await fillBirth(page, '10', '06', '2025');
  await expect(page.getByText('Dương lịch: 04/07/2025')).toBeVisible();
  await page.getByLabel('Sinh vào tháng 6 nhuận').check();
  await expect(page.getByText('Dương lịch: 03/08/2025')).toBeVisible();
});

test('biểu mẫu báo lỗi rõ ràng và không lập lá số thay thế', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Lập lá số' }).click();
  await expect(page.getByText('Nhập đủ ngày, tháng và năm sinh')).toBeVisible();
  await expect(page.getByText('Chọn giờ sinh.')).toBeVisible();
  await expect(page.getByText('Chọn giới tính.')).toBeVisible();
  await expect(page.getByPlaceholder('Ngày', { exact: true })).toBeFocused();
  await fillBirth(page, '31', '02', '1990');
  await page.getByRole('button', { name: 'Lập lá số' }).click();
  await expect(page).toHaveURL(/\/$/);
});

test('đổi năm xem cập nhật sao lưu và giữ năm khi chuyển mục', async ({ page }) => {
  await page.goto('/la-so/mau/thien-ban');
  await page.getByRole('button', { name: 'Năm trước' }).click();
  await expect(page).toHaveURL(/nam=2025/);
  // 2025 Ất Tỵ: Lưu Thái Tuế tại Tỵ (Quan Lộc của lá số mẫu).
  await expect(page.getByRole('button', { name: /^Cung Quan Lộc/ })).toContainText('L.Thái Tuế');
  await page.getByRole('link', { name: 'Tổng quan' }).click();
  await expect(page.getByRole('heading', { name: 'Năm 2025 Ất Tỵ' })).toBeVisible();
});

test('chọn cung thấy tam hợp, xung chiếu, chi tiết và đi được cung trước sau', async ({ page }) => {
  await page.setViewportSize(SIZES.desktop);
  await page.goto('/la-so/mau/thien-ban');
  await page.getByRole('button', { name: /^Cung Quan Lộc/ }).click();
  const detail = page.getByLabel('Chi tiết cung');
  await expect(detail.getByRole('heading', { name: 'Cung Quan Lộc' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Cung Phu Thê/ })).toContainText('Xung chiếu');
  await expect(page.getByRole('button', { name: /^Cung (Tài Bạch|Mệnh),/ }).first()).toContainText('Tam hợp');
  await detail.getByRole('button', { name: 'Cung sau' }).click();
  await expect(detail.getByRole('heading', { name: 'Cung Nô Bộc' })).toBeVisible();
  await page.getByLabel('Sao lưu 2026').uncheck();
  await expect(page.getByRole('button', { name: /^Cung Quan Lộc/ })).not.toContainText('L.Lộc Tồn');
});

test('mobile: bản gọn, bảng chi tiết, bản đầy đủ và thu phóng', async ({ page }) => {
  await page.setViewportSize(SIZES.mobile);
  await page.goto('/la-so/mau/thien-ban');
  await page.getByRole('button', { name: /^Cung Mệnh/ }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByText('Thiên Cơ', { exact: false }).first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await page.getByRole('button', { name: 'Đầy đủ' }).click();
  const before = await page.getByRole('button', { name: /^Cung Mệnh/ }).evaluate((e) => e.getBoundingClientRect().width);
  await page.getByRole('button', { name: 'Thu nhỏ' }).click();
  await expect.poll(() => page.getByRole('button', { name: /^Cung Mệnh/ }).evaluate((e) => e.getBoundingClientRect().width)).toBeLessThan(before);
});

test('tải ảnh lá số', async ({ page }) => {
  await page.goto('/la-so/mau/thien-ban');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Tải ảnh' }).click();
  expect((await download).suggestedFilename()).toBe('la-so-la-so-mau-2026.png');
});

test('luận giải dùng lá số thật, đánh dấu căn cứ sai và lưu vào hồ sơ', async ({ page }) => {
  await createProfile(page, 'Bình');
  await page.getByRole('link', { name: 'Luận giải', exact: true }).click();
  await page.getByRole('button', { name: 'Tạo bài luận' }).click();
  await expect(page.getByRole('button', { name: 'Tạo lại' })).toBeVisible();
  await expect(page.getByText('Diễn giải của AI')).toBeVisible();
  await expect(page.getByText(/Tạo ngày .* bằng gemini-3-flash-preview/)).toBeVisible();
  await expect(page.getByText('1 trên 2 căn cứ khớp với lá số.')).toBeVisible();
  await expect(page.locator('.cite-bad')).toContainText('Sao Không Có');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Tạo lại' })).toBeVisible();
});

test('các nhóm luận giải mở được từng chủ đề', async ({ page }) => {
  for (const [group, topic] of [['Thấu hiểu bản thân', 'Sự nghiệp & tiền tài'], ['Mười hai cung', 'Cung Quan Lộc']]) {
    await page.goto('/la-so/mau/luan-giai');
    await page.getByRole('link', { name: group }).click();
    await page.getByRole('link', { name: topic }).first().click();
    await expect(page.getByRole('button', { name: 'Tạo bài luận' })).toBeVisible();
  }
  await page.goto('/la-so/mau/luan-giai/chuyen-sau/khong-co.1');
  await expect(page.getByRole('button', { name: 'Tạo bài luận' })).toHaveCount(0);
});

test('hỏi đáp: gửi câu hỏi, lỗi dịch vụ và hỏi lại', async ({ page }) => {
  await page.goto('/la-so/mau/hoi-dap');
  await page.getByRole('button', { name: 'Điểm mù lớn nhất của tôi là gì?' }).click();
  await expect(page.getByRole('log')).toContainText('Trao đổi với người bạn tin cậy');
  await page.getByLabel('Câu hỏi của bạn').fill('LOI-AI');
  await page.getByLabel('Câu hỏi của bạn').press('Enter');
  await expect(page.getByRole('alert')).toContainText('Các dịch vụ AI miễn phí đang hết lượt hoặc gián đoạn');
  await expect(page.getByRole('button', { name: 'Hỏi lại' })).toBeVisible();
  await page.getByRole('button', { name: 'Bắt đầu lại' }).click();
  await expect(page.getByRole('button', { name: 'Điểm mù lớn nhất của tôi là gì?' })).toBeVisible();
});

test('mọi dịch vụ AI đều hỏng: vẫn lập và xem lá số bình thường, không cần gọi máy chủ', async ({ page }) => {
  const calls: string[] = [];
  await page.route('**/api/**', (r) => { calls.push(r.request().url()); return r.abort(); });
  await createProfile(page, 'Không cần AI');
  await expect(page.getByText('Cung Mệnh tại Kỷ Sửu')).toBeVisible();
  await page.getByRole('button', { name: 'Năm trước' }).click();
  await page.getByRole('link', { name: 'Thiên bàn' }).click();
  await expect(page.getByRole('button', { name: /^Cung Quan Lộc/ })).toContainText('L.Thái Tuế');
  expect(calls).toEqual([]);
  await page.getByRole('link', { name: 'Luận giải', exact: true }).click();
  await page.getByRole('button', { name: 'Tạo bài luận' }).click();
  await expect(page.getByText('Chưa tạo được bài luận')).toBeVisible();
  await expect(page.getByText('Dữ kiện chính của lá số')).toBeVisible();
});

test('hồ sơ: tìm không dấu, sửa, xóa có xác nhận', async ({ page }) => {
  await createProfile(page, 'Khánh');
  await createProfile(page, 'Mẹ', '02', '03', '1965');
  await page.goto('/ho-so');
  await page.getByRole('searchbox').fill('khanh');
  await expect(page.getByRole('link', { name: /Khánh/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Mẹ/ })).toHaveCount(0);
  await page.getByRole('searchbox').fill('02/03/1965');
  await expect(page.getByRole('link', { name: /Mẹ/ })).toBeVisible();
  await page.getByRole('searchbox').fill('không có');
  await page.getByRole('button', { name: 'Xóa tìm kiếm' }).click();

  await page.getByRole('button', { name: 'Sửa hồ sơ Mẹ' }).click();
  await page.getByRole('dialog').getByLabel(/Tên hồ sơ/).fill('Mẹ Lan');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByRole('link', { name: /Mẹ Lan/ })).toBeVisible();

  await page.getByRole('button', { name: 'Xóa hồ sơ Mẹ Lan' }).click();
  await page.getByRole('button', { name: 'Giữ lại' }).click();
  await expect(page.getByRole('link', { name: /Mẹ Lan/ })).toBeVisible();
  await page.getByRole('button', { name: 'Xóa hồ sơ Mẹ Lan' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xóa hồ sơ' }).click();
  await expect(page.getByRole('link', { name: /Mẹ Lan/ })).toHaveCount(0);
});

test('địa chỉ sai và lá số không tồn tại có lối ra', async ({ page }) => {
  await page.goto('/khong-co');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.goto('/la-so/khong-co');
  await expect(page.getByRole('heading', { name: 'Không tìm thấy lá số' })).toBeVisible();
});

test('API key không xuất hiện trong HTML hay JavaScript gửi tới trình duyệt', async ({ page, request }) => {
  const bodies: Promise<string>[] = [];
  page.on('response', (r) => { if (/html|javascript/.test(r.headers()['content-type'] ?? '')) bodies.push(r.text()); });
  await page.goto('/la-so/mau/luan-giai', { waitUntil: 'networkidle' });
  const all = (await Promise.all(bodies)).join('');
  expect(all.length).toBeGreaterThan(100_000);
  expect(all).not.toContain('e2e-secret-key');
  expect(all).not.toMatch(/GEMINI_API_KEY|emulatorSignIn/);
  expect(await (await request.get('/api/health')).json()).toEqual({ status: 'ok', ai: true });
});

for (const [name, size] of Object.entries(SIZES)) {
  test(`${name}: không trang nào bị tràn ngang`, async ({ page }) => {
    await page.setViewportSize(size);
    for (const path of ['/', '/ho-so', '/phuong-phap', '/la-so/mau', '/la-so/mau/thien-ban', '/la-so/mau/luan-giai', '/la-so/mau/luan-giai/chuyen-sau', '/la-so/mau/hoi-dap']) {
      await page.goto(path);
      await expect(page.locator('h1').first()).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
    }
  });
}
