import { expect, test, type Page } from '@playwright/test';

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
