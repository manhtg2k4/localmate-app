import { test, expect } from '@playwright/test';
import { attachRuntimeMonitor, authenticateAdminSession } from './fixtures/test-helpers';

test.describe('Module 1: Xác thực & Phiên làm việc (Auth & Session)', () => {

  test('TC-AUTH-01: Hiển thị màn hình đăng nhập đầy đủ & đúng CSS', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);
    await page.goto('/login');

    await expect(page.getByText('Quản trị LocalMate')).toBeVisible();
    await expect(page.getByText('Đăng nhập để quản lý tour, hướng dẫn viên và nền tảng')).toBeVisible();
    await expect(page.getByPlaceholder('admin@localmate.com')).toBeVisible();
    await expect(page.getByPlaceholder('••••••••')).toBeVisible();
    await expect(page.getByRole('button', { name: /Đăng nhập hệ thống/i })).toBeVisible();
    await expect(page.getByText('Tài khoản mẫu nhanh')).toBeVisible();

    // Kiểm tra hộp tài khoản mẫu có border style hợp lệ (không dính 'border-dashed' sai cú pháp CSS)
    const demoBoxBorder = await page.getByText('Tài khoản mẫu nhanh')
      .locator('xpath=ancestor::div[2]')
      .evaluate((el) => getComputedStyle(el).borderTopStyle);
    expect(demoBoxBorder).toBe('dashed');

    monitor.assertClean();
  });

  test('TC-AUTH-02: Validation khi bỏ trống và khi nhập sai định dạng Email/Mật khẩu', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);
    await page.goto('/login');

    await page.getByRole('button', { name: /Đăng nhập hệ thống/i }).click();
    await expect(page.getByText('Vui lòng nhập email quản trị viên')).toBeVisible();
    await expect(page.getByText('Vui lòng nhập mật khẩu')).toBeVisible();

    // Nhập email sai định dạng phải báo lỗi định dạng riêng
    await page.getByPlaceholder('admin@localmate.com').fill('not-an-email');
    await page.getByPlaceholder('••••••••').fill('admin123');
    await page.getByRole('button', { name: /Đăng nhập hệ thống/i }).click();
    await expect(page.getByText('Email không đúng định dạng')).toBeVisible();

    monitor.assertClean();
  });

  test('TC-AUTH-03: Báo lỗi khi nhập sai mật khẩu (401)', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page, {
      allowedHttpStatuses: [401],
      allowedConsoleSubstrings: ['status of 401'],
    });
    await page.goto('/login');

    await page.getByPlaceholder('admin@localmate.com').fill('admin@localmate.com');
    await page.getByPlaceholder('••••••••').fill('wrongpassword');
    await page.getByRole('button', { name: /Đăng nhập hệ thống/i }).click();

    await expect(page.locator('.ant-message-notice').first()).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    const token = await page.evaluate(() => localStorage.getItem('accessToken'));
    expect(token).toBeNull();

    monitor.assertClean();
  });

  test('TC-AUTH-04: Từ chối tài khoản không phải ADMIN (Tourist/Guide)', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);
    await page.goto('/login');

    await page.getByPlaceholder('admin@localmate.com').fill('tourist@test.com');
    await page.getByPlaceholder('••••••••').fill('password123');
    await page.getByRole('button', { name: /Đăng nhập hệ thống/i }).click();

    await expect(page.getByText('Truy cập bị từ chối. Yêu cầu tài khoản Quản trị viên.')).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
    const token = await page.evaluate(() => localStorage.getItem('accessToken'));
    expect(token).toBeNull();

    monitor.assertClean();
  });

  test('TC-AUTH-05: Tự động điền & đăng nhập thành công Admin vào Dashboard', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);
    await page.goto('/login');

    await page.getByRole('button', { name: 'Tự động điền' }).click();
    await expect(page.getByPlaceholder('admin@localmate.com')).toHaveValue('admin@localmate.com');
    await expect(page.getByPlaceholder('••••••••')).toHaveValue('admin123');

    await page.getByRole('button', { name: /Đăng nhập hệ thống/i }).click();
    await page.waitForURL('**/');
    await expect(page.getByText(/Chào mừng trở lại, Quản trị viên LocalMate!/)).toBeVisible();

    const storedToken = await page.evaluate(() => localStorage.getItem('accessToken'));
    expect(storedToken).toBeTruthy();

    monitor.assertClean();
  });

  test('TC-AUTH-06: Bảo vệ route khi chưa login, sai role hoặc localStorage bị hỏng', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    // 1. Chưa đăng nhập -> đá về /login
    await page.goto('/bookings');
    await page.waitForURL('**/login');

    // 2. Token có nhưng role không phải ADMIN hoặc JSON user hỏng -> không crash, đá về /login
    await page.addInitScript(() => {
      localStorage.setItem('accessToken', 'fake_token');
      localStorage.setItem('user', '{broken_json');
    });
    await page.goto('/users');
    await page.waitForURL('**/login');
    await expect(page.getByRole('button', { name: /Đăng nhập hệ thống/i })).toBeVisible();

    monitor.assertClean();
  });

  test('TC-AUTH-07: Tên Admin hiển thị trên Header, mở Cài đặt hệ thống & Đăng xuất', async ({ page, request }) => {
    const monitor = attachRuntimeMonitor(page);
    await authenticateAdminSession(page, request);
    await page.goto('/');

    // Tên Admin trên header phải hiển thị (không bị display: none)
    const headerUser = page.locator('.ant-layout-header').getByText('Quản trị viên hệ thống');
    await expect(headerUser).toBeVisible();

    // Mở dropdown Admin và bấm Cài đặt hệ thống
    await headerUser.click();
    const settingsItem = page.getByText('Cài đặt hệ thống');
    await expect(settingsItem).toBeVisible();
    await settingsItem.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.locator('.ant-modal-close').first().click();

    // Mở lại dropdown và Đăng xuất
    await headerUser.click();
    await page.getByText('Đăng xuất').click();
    await page.waitForURL('**/login');
    const token = await page.evaluate(() => localStorage.getItem('accessToken'));
    expect(token).toBeNull();

    monitor.assertClean();
  });
});
