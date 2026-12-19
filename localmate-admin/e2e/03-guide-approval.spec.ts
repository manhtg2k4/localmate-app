import { test, expect } from '@playwright/test';
import { attachRuntimeMonitor, authenticateAdminSession } from './fixtures/test-helpers';

test.describe('Module 3: Hệ thống xét duyệt Hướng dẫn viên (Guide Approval)', () => {

  test.beforeEach(async ({ page, request }) => {
    await authenticateAdminSession(page, request);
    await page.goto('/guides');
  });

  test('TC-GUIDE-01: Hiển thị danh sách hồ sơ HDV đang chờ duyệt từ DB', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    await expect(page.getByText('Xét duyệt hồ sơ Hướng dẫn viên')).toBeVisible();
    await expect(page.getByText('Hoàng Quốc Bảo')).toBeVisible();
    await expect(page.getByText('pending1@test.com')).toBeVisible();
    await expect(page.getByText('Nguyễn Mai Chi')).toBeVisible();
    await expect(page.getByText('pending2@test.com')).toBeVisible();

    monitor.assertClean();
  });

  test('TC-GUIDE-02: Tìm kiếm ứng viên chờ duyệt theo tên hoặc email', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    const searchInput = page.getByPlaceholder('Tìm kiếm theo tên hoặc email...');
    await searchInput.fill('Hoàng Quốc Bảo');

    await expect(page.getByText('Hoàng Quốc Bảo')).toBeVisible();
    await expect(page.getByText('Nguyễn Mai Chi')).not.toBeVisible();

    await searchInput.clear();
    await expect(page.getByText('Nguyễn Mai Chi')).toBeVisible();

    monitor.assertClean();
  });

  test('TC-GUIDE-03: Xem chi tiết hồ sơ & hiển thị ảnh giấy tờ xác minh thật', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    await page.getByRole('button', { name: /Xem hồ sơ/i }).first().click();
    const modal = page.getByRole('dialog');
    await expect(modal).toBeVisible();
    await expect(modal.getByText('Chi tiết & Xác minh hồ sơ HDV')).toBeVisible();

    // Chuyển sang tab Giấy tờ xác minh -> phải hiển thị ảnh CCCD/chứng chỉ thật từ DB
    await modal.getByRole('tab', { name: 'Giấy tờ xác minh' }).click();
    await expect(modal.locator('img').first()).toBeVisible();

    await page.locator('.ant-modal-close').first().click();
    await expect(modal).not.toBeVisible();

    monitor.assertClean();
  });

  test('TC-GUIDE-04: Phê duyệt hồ sơ HDV & cập nhật badge Sidebar', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    const row = page.locator('tbody tr', { hasText: 'Hoàng Quốc Bảo' });
    await expect(row).toBeVisible();

    await row.getByRole('button', { name: 'Duyệt' }).click();
    await expect(page.getByText('Đã phê duyệt hồ sơ hướng dẫn viên thành công!')).toBeVisible();
    await expect(page.locator('tbody tr', { hasText: 'Hoàng Quốc Bảo' })).toHaveCount(0);

    // Badge đếm hồ sơ chờ trên Sidebar phải giảm xuống còn 1
    await expect(page.locator('.ant-layout-sider .ant-badge-count')).toHaveText('1');

    monitor.assertClean();
  });

  test('TC-GUIDE-05: Từ chối hồ sơ kèm validation rỗng và lý do từ chối', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    const row = page.locator('tbody tr', { hasText: 'Nguyễn Mai Chi' });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Từ chối' }).click();

    const rejectModal = page.getByRole('dialog');
    await expect(rejectModal.getByText('Từ chối hồ sơ ứng viên')).toBeVisible();

    // Thử submit rỗng -> hiện cảnh báo, không gửi API
    await rejectModal.getByRole('button', { name: 'Xác nhận từ chối' }).click();
    await expect(page.getByText('Vui lòng nhập lý do từ chối')).toBeVisible();

    // Nhập lý do hợp lệ
    await rejectModal.locator('textarea').fill('Ảnh CCCD chưa rõ nét, vui lòng tải lại bản chụp đầy đủ.');
    await rejectModal.getByRole('button', { name: 'Xác nhận từ chối' }).click();

    await expect(page.getByText('Đã từ chối hồ sơ ứng viên')).toBeVisible();
    await expect(rejectModal).not.toBeVisible();

    monitor.assertClean();
  });
});
