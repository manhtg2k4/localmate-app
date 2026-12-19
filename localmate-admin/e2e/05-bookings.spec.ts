import { test, expect } from '@playwright/test';
import { attachRuntimeMonitor, authenticateAdminSession } from './fixtures/test-helpers';

test.describe('Module 5: Quản lý Đặt tour (Booking Management)', () => {

  test.beforeEach(async ({ page, request }) => {
    await authenticateAdminSession(page, request);
    await page.goto('/bookings');
  });

  test('TC-BOOK-01: Hiển thị danh sách các đơn đặt tour với đầy đủ cột & phân trang', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    await expect(page.getByText(/Quản lý đặt tour \(\d+\)/)).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Mã đặt tour' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Khách du lịch' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'HDV phụ trách' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Điểm tham quan' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Ngày khởi hành' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Tổng tiền' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: 'Trạng thái' })).toBeVisible();

    await expect(page.locator('tbody tr.ant-table-row').first()).toBeVisible();
    await expect(page.getByText(/Phí sàn:/).first()).toBeVisible();

    monitor.assertClean();
  });

  test('TC-BOOK-02: Lọc đơn đặt tour theo trạng thái (kể cả Đang diễn ra)', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    const statusSelect = page.locator('.ant-select').first();

    // Lọc Đã xác nhận
    await statusSelect.click();
    await page.locator('.ant-select-item-option-content').getByText('Đã xác nhận', { exact: true }).click();
    await expect(page.locator('tbody tr.ant-table-row').first()).toBeVisible();
    const confirmedTags = page.locator('tbody tr.ant-table-row .ant-tag', { hasText: 'Đã xác nhận' });
    await expect(confirmedTags.first()).toBeVisible();

    // Kiểm tra có option Đang diễn ra (ACTIVE)
    await statusSelect.click();
    await expect(page.locator('.ant-select-item-option-content').getByText('Đang diễn ra', { exact: true })).toBeVisible();
    await page.locator('.ant-select-item-option-content').getByText('Chờ duyệt', { exact: true }).click();
    const pendingTags = page.locator('tbody tr.ant-table-row .ant-tag', { hasText: 'Chờ duyệt' });
    await expect(pendingTags.first()).toBeVisible();
    expect(await pendingTags.count()).toBeGreaterThan(0);

    monitor.assertClean();
  });

  test('TC-BOOK-03: Mở modal chi tiết đơn đặt tour với trạng thái tiếng Việt chuẩn', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    await page.getByRole('button', { name: /Chi tiết/i }).first().click();
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await expect(modal.getByText(/Chi tiết đơn tour #/)).toBeVisible();
    await expect(modal.getByText('Khách du lịch')).toBeVisible();
    await expect(modal.getByText('Hướng dẫn viên')).toBeVisible();

    // Không được hiển thị mã trạng thái thô bằng tiếng Anh trong modal chi tiết
    await expect(modal).not.toContainText(/\b(PENDING|CONFIRMED|COMPLETED|CANCELLED|REJECTED)\b/);

    await page.locator('.ant-modal-close').first().click();
    await expect(modal).not.toBeVisible();

    monitor.assertClean();
  });
});
