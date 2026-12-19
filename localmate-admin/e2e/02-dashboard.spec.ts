import { test, expect } from '@playwright/test';
import { attachRuntimeMonitor, authenticateAdminSession, BACKEND_API_URL } from './fixtures/test-helpers';

test.describe('Module 2: Bảng điều khiển & Điều hướng (Dashboard & Layout)', () => {

  test.beforeEach(async ({ page, request }) => {
    await authenticateAdminSession(page, request);
  });

  test('TC-DASH-01: Hiển thị 5 KPI Cards đúng số liệu từ Backend', async ({ page, request }) => {
    const warnings: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'warning' && msg.text().includes('deprecated')) {
        warnings.push(msg.text());
      }
    });
    const monitor = attachRuntimeMonitor(page);

    const session = await authenticateAdminSession(page, request);
    const dashApiRes = await request.get(`${BACKEND_API_URL}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${session.accessToken}` },
    });
    const dashJson = await dashApiRes.json();

    await page.goto('/');
    await expect(page.getByText(/Chào mừng trở lại, Quản trị viên LocalMate!/)).toBeVisible();

    await expect(page.getByText('Tổng người dùng')).toBeVisible();
    await expect(page.getByText('HDV đang hoạt động')).toBeVisible();
    await expect(page.getByText('Tổng số tour đặt')).toBeVisible();
    await expect(page.getByText('Doanh thu hoa hồng sàn')).toBeVisible();
    await expect(page.getByText('Hồ sơ chờ duyệt')).toBeVisible();

    await expect(page.locator('.ant-statistic-content-value').first()).toContainText(String(dashJson.data.totalUsers));
    expect(warnings, `Antd deprecation warnings: ${warnings.join(' | ')}`).toEqual([]);

    monitor.assertClean();
  });

  test('TC-DASH-02: Biểu đồ Doanh thu & Số lượng đặt tour render với dữ liệu thật', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);
    await page.goto('/');

    await expect(page.getByText('Xu hướng doanh thu & tăng trưởng')).toBeVisible();
    await expect(page.getByText('Số lượng đặt tour')).toBeVisible();
    await expect(page.locator('.recharts-wrapper').first()).toBeVisible();
    await expect(page.locator('.recharts-wrapper').nth(1)).toBeVisible();

    monitor.assertClean();
  });

  test('TC-DASH-03: Bảng Hoạt động đặt tour gần đây & Modal chi tiết + Xem tất cả tour', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);
    await page.goto('/');

    await expect(page.getByText('Hoạt động đặt tour gần đây')).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Khách du lịch' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Hướng dẫn viên' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Ngày khởi hành' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Tổng tiền' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Trạng thái' })).toBeVisible();

    // Mở modal chi tiết của dòng đầu tiên
    await page.getByRole('button', { name: /Chi tiết/i }).first().click();
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await expect(modal.getByText(/Chi tiết đơn tour #/)).toBeVisible();
    // Trạng thái trong modal phải được Việt hóa (không để raw uppercase)
    await expect(modal).not.toContainText(/\b(PENDING|CONFIRMED|COMPLETED|CANCELLED|REJECTED)\b/);

    await page.locator('.ant-modal-close').first().click();
    await expect(modal).not.toBeVisible();

    // Bấm Xem tất cả tour chuyển sang /bookings
    await page.getByRole('button', { name: /Xem tất cả tour/i }).click();
    await page.waitForURL('**/bookings');

    monitor.assertClean();
  });

  test('TC-DASH-04: Thu gọn/mở rộng Sidebar & Ô tìm kiếm Header hoạt động', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);
    await page.goto('/');

    const sider = page.locator('.ant-layout-sider');
    await expect(sider).toBeVisible();

    const toggleBtn = page.locator('.ant-layout-header button').first();
    await toggleBtn.click();
    await expect(page.locator('.ant-layout-sider-collapsed')).toBeVisible();
    await toggleBtn.click();
    await expect(page.locator('.ant-layout-sider-collapsed')).not.toBeVisible();

    // Ô tìm kiếm toàn cục trên header -> nhập "John Smith" + Enter phải điều hướng và lọc kết quả
    const globalSearch = page.getByPlaceholder('Tìm kiếm HDV, tour, người dùng...');
    await globalSearch.fill('John Smith');
    await globalSearch.press('Enter');
    await page.waitForURL(/\/users/);
    await expect(page.locator('table').getByText('John Smith')).toBeVisible();

    monitor.assertClean();
  });
});
