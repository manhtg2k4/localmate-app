import { test, expect } from '@playwright/test';
import { attachRuntimeMonitor, authenticateAdminSession } from './fixtures/test-helpers';

test.describe('Module 4: Quản lý tài khoản Người dùng (User Management)', () => {

  test.beforeEach(async ({ page, request }) => {
    await authenticateAdminSession(page, request);
    await page.goto('/users');
  });

  test('TC-USER-01: Hiển thị danh sách người dùng & bảo vệ không tự khóa tài khoản ADMIN đang đăng nhập', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    await expect(page.getByText(/Danh bạ người dùng \(\d+\)/)).toBeVisible();
    await expect(page.locator('tbody tr.ant-table-row').first()).toBeVisible();

    // Admin được tạo đầu tiên nên nằm ở trang 2 khi sort mới nhất -> tìm đúng admin@localmate.com để kiểm tra nút Khóa bị vô hiệu hóa
    await page.getByPlaceholder('Tìm tên hoặc email...').fill('admin@localmate.com');
    const adminRow = page.locator('tbody tr.ant-table-row', { hasText: 'admin@localmate.com' });
    await expect(adminRow).toBeVisible();
    const adminBlockBtn = adminRow.getByRole('button', { name: /Khóa/i });
    await expect(adminBlockBtn).toBeDisabled();

    monitor.assertClean();
  });

  test('TC-USER-02: Lọc theo vai trò từ trang 2 phải reset về trang 1', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    // Nếu có trang 2 thì chuyển sang trang 2 trước để kiểm tra lỗi quên reset page
    const page2Item = page.locator('.ant-pagination-item-2');
    if ((await page2Item.count()) > 0) {
      await page2Item.click();
      await expect(page.locator('.ant-pagination-item-2.ant-pagination-item-active')).toBeVisible();
    }

    // Lọc theo vai trò Quản trị viên (chỉ có 1 bản ghi) -> phải tự về trang 1 và hiển thị Quản trị viên hệ thống
    await page.locator('.ant-select').first().click();
    await page.locator('.ant-select-item-option-content').getByText('Quản trị viên', { exact: true }).click();
    await expect(page.locator('tbody tr', { hasText: 'admin@localmate.com' })).toBeVisible();

    // Lọc theo Khách du lịch
    await page.locator('.ant-select').first().click();
    await page.locator('.ant-select-item-option-content').getByText('Khách du lịch', { exact: true }).click();
    await expect(page.locator('tbody tr', { hasText: 'tourist@test.com' })).toBeVisible();

    monitor.assertClean();
  });

  test('TC-USER-03: Tìm kiếm người dùng theo tên/email & hiển thị đúng từ trang 1', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    // Chuyển sang trang 2 trước nếu có
    const page2Item = page.locator('.ant-pagination-item-2');
    if ((await page2Item.count()) > 0) {
      await page2Item.click();
    }

    const searchInput = page.getByPlaceholder('Tìm tên hoặc email...');
    await searchInput.fill('John Smith');

    await expect(page.locator('tbody tr', { hasText: 'tourist@test.com' })).toBeVisible();
    await expect(page.locator('tbody tr', { hasText: 'admin@localmate.com' })).toHaveCount(0);

    monitor.assertClean();
  });

  test('TC-USER-04: Khóa và Mở khóa tài khoản người dùng (lưu bền vững qua reload)', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    const searchInput = page.getByPlaceholder('Tìm tên hoặc email...');
    await searchInput.fill('sarah@test.com');

    const row = page.locator('tbody tr', { hasText: 'sarah@test.com' });
    await expect(row).toBeVisible();

    await row.getByRole('button', { name: 'Khóa' }).click();
    const confirmModal = page.locator('.ant-modal-confirm');
    await expect(confirmModal).toBeVisible();
    await confirmModal.getByRole('button', { name: 'Xác nhận khóa' }).click();

    await expect(page.getByText(/Đã khóa tài khoản/)).toBeVisible();
    await expect(row.getByText('ĐÃ KHÓA')).toBeVisible();

    // Reload lại trang để xác minh trạng thái đã lưu thật vào MongoDB
    await page.reload();
    await page.getByPlaceholder('Tìm tên hoặc email...').fill('sarah@test.com');
    const reloadedRow = page.locator('tbody tr', { hasText: 'sarah@test.com' });
    await expect(reloadedRow.getByText('ĐÃ KHÓA')).toBeVisible();

    // Mở khóa lại
    await reloadedRow.getByRole('button', { name: 'Mở khóa' }).click();
    await expect(page.getByText(/Đã mở khóa tài khoản/)).toBeVisible();
    await expect(reloadedRow.getByText('HOẠT ĐỘNG')).toBeVisible();

    monitor.assertClean();
  });
});
