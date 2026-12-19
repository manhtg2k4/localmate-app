import { test, expect } from '@playwright/test';
import { ACCOUNTS, T as tr, api, loginMobile, registerMobile, PASSWORD, visible } from './helpers';

test.describe('Xác thực & phân luồng theo vai trò', () => {
  test('Màn đăng nhập hiển thị đủ trường và tài khoản demo', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input[placeholder="name@example.com"]')).toBeVisible();
    await expect(page.locator('input[placeholder="••••••••"]')).toBeVisible();
    await expect(page.getByText('Tài khoản Du khách')).toBeVisible();
    await expect(page.getByText('Tài khoản HDV Bản địa')).toBeVisible();
  });

  test('Đăng nhập sai mật khẩu: ở lại trang login và không có token', async ({ page }) => {
    await loginMobile(page, ACCOUNTS.tourist.email, 'sai-mat-khau-123');
    await page.waitForTimeout(2500);
    expect(page.url()).toContain('/login');
    const stored = await page.evaluate(() => window.localStorage.getItem('secure_accessToken'));
    expect(stored).toBeNull();
  });

  test('Tourist đăng nhập → vào Home du khách', async ({ page }) => {
    await loginMobile(page, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password);
    await expect(page.getByText('Khám phá').first()).toBeVisible({ timeout: 30000 });
    await expect(page.getByText('Chuyến đi').first()).toBeVisible();
  });

  test('Guide đã duyệt đăng nhập → vào app Guide (không phải màn chờ duyệt)', async ({ page }) => {
    await loginMobile(page, ACCOUNTS.guide.email, ACCOUNTS.guide.password);
    await page.waitForSelector('[role=tab]', { timeout: 30000 });
    expect(page.url()).not.toMatch(/pending|login/);
  });

  test('Đăng ký Tourist mới → vào Home và lưu phiên đăng nhập', async ({ page }) => {
    const email = `e2e.tourist.${Date.now()}@test.com`;
    await registerMobile(page, { name: 'E2E Tourist', email, role: 'TOURIST' });
    await expect(page.getByText('Khám phá').first()).toBeVisible({ timeout: 30000 });
    // Reload keeps the session (token persisted, /auth/me succeeds)
    await page.reload();
    await expect(page.getByText('Khám phá').first()).toBeVisible({ timeout: 30000 });
  });

  test('Đăng ký trùng email bị từ chối (409)', async () => {
    const r = await api('POST', '/auth/register', null, { email: ACCOUNTS.tourist.email, password: PASSWORD, fullName: 'Dup', role: 'TOURIST' });
    expect(r.status).toBe(409);
  });

  test('Mật khẩu < 8 ký tự bị từ chối ở backend', async () => {
    const r = await api('POST', '/auth/register', null, { email: `short.${Date.now()}@test.com`, password: '123', fullName: 'Short', role: 'TOURIST' });
    expect(r.status).toBe(400);
  });

  test('Route cần đăng nhập trả 401; Tourist vào /admin bị 403', async () => {
    expect((await api('GET', '/bookings')).status).toBe(401);
    const login = await api('POST', '/auth/login', null, ACCOUNTS.tourist);
    expect((await api('GET', '/admin/dashboard', login.data.accessToken)).status).toBe(403);
  });

  test('Nút quay lại khi mở thẳng trang đăng ký (không có trang trước): về màn đăng nhập, không lỗi GO_BACK', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto('/register'); // opened directly: the history has no previous screen
    await visible(page, tr('authProfile_createAccount'), { exact: true }).waitFor({ timeout: 40000 });
    await page.getByLabel(tr('back')).locator('visible=true').first().click();
    await page.waitForURL(/login/, { timeout: 20000 });
    expect(errors.filter((e) => /GO_BACK|not handled by any navigator/.test(e))).toEqual([]);
  });
});
