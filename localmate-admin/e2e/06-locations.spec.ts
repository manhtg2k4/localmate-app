import { test, expect } from '@playwright/test';
import { attachRuntimeMonitor, authenticateAdminSession } from './fixtures/test-helpers';

test.describe('Module 6: Quản lý Địa điểm du lịch (Location Management)', () => {
  const createdName = 'Bảo Tàng Dân Tộc Học QA';

  test.beforeEach(async ({ page, request }) => {
    await authenticateAdminSession(page, request);
    await page.goto('/locations');
  });

  test('TC-LOC-01: Hiển thị danh mục địa điểm du lịch từ Backend', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    await expect(page.getByText(/Danh mục địa điểm du lịch/)).toBeVisible();
    await expect(page.getByText('Hồ Hoàn Kiếm')).toBeVisible();
    await expect(page.getByText('Phố Cổ Hà Nội')).toBeVisible();

    monitor.assertClean();
  });

  test('TC-LOC-02: Tìm kiếm địa điểm theo tên hoặc thành phố và xóa bộ lọc', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    const searchInput = page.getByPlaceholder('Tìm theo tên hoặc thành phố...');
    await searchInput.fill('Fansipan');

    await expect(page.getByText('Đỉnh Fansipan')).toBeVisible();
    await expect(page.getByText('Hồ Hoàn Kiếm')).not.toBeVisible();

    await searchInput.clear();
    await expect(page.getByText('Hồ Hoàn Kiếm')).toBeVisible();

    monitor.assertClean();
  });

  test('TC-LOC-03: Validation form (rỗng/chỉ có khoảng trắng) & Tạo địa điểm mới thật vào DB', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    await page.getByRole('button', { name: /Thêm địa điểm/i }).click();
    const modal = page.getByRole('dialog');
    await expect(modal.getByText('Thêm địa điểm du lịch mới')).toBeVisible();

    // 1. Bấm Lưu khi bỏ trống
    await modal.getByRole('button', { name: /Lưu địa điểm/i }).click();
    await expect(modal.getByText('Vui lòng nhập tên địa điểm')).toBeVisible();
    await expect(modal.getByText('Vui lòng nhập thành phố')).toBeVisible();

    // 2. Nhập toàn khoảng trắng ở tên địa điểm -> vẫn phải bị chặn
    await modal.getByLabel('Tên địa điểm').fill('   ');
    await modal.getByRole('button', { name: /Lưu địa điểm/i }).click();
    await expect(modal.getByText('Vui lòng nhập tên địa điểm')).toBeVisible();

    // 3. Nhập đầy đủ thông tin hợp lệ (bao gồm trường Địa chỉ)
    await modal.getByLabel('Tên địa điểm').fill(createdName);
    await modal.getByLabel('Tỉnh / Thành phố').fill('Hà Nội');
    await modal.getByLabel('Quận / Huyện').fill('Cầu Giấy');
    await modal.getByLabel('Địa chỉ cụ thể').fill('Nguyễn Văn Huyên, Quan Hoa, Cầu Giấy');

    await modal.locator('#category').click();
    await page.locator('.ant-select-item-option-content').getByText('Văn hóa & Lịch sử').click();

    await modal.locator('#priceRange').click();
    await page.locator('.ant-select-item-option-content').getByText('Tiết kiệm (₫)').click();

    await modal.getByLabel(/Từ khóa/).fill('bảo tàng, văn hóa, gia đình');
    await modal.getByLabel('Mô tả tóm tắt').fill('Không gian trưng bày văn hóa 54 dân tộc Việt Nam.');

    await modal.getByRole('button', { name: /Lưu địa điểm/i }).click();
    await expect(modal).not.toBeVisible();

    await page.getByPlaceholder('Tìm theo tên hoặc thành phố...').fill(createdName);
    await expect(page.locator('tbody tr', { hasText: createdName })).toBeVisible();

    monitor.assertClean();
  });

  test('TC-LOC-04: Chỉnh sửa địa điểm vừa tạo & kiểm tra lưu bền vững sau reload', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    const searchInput = page.getByPlaceholder('Tìm theo tên hoặc thành phố...');
    await searchInput.fill(createdName);

    const row = page.locator('tbody tr', { hasText: createdName });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: /Sửa/i }).click();

    const modal = page.getByRole('dialog');
    await expect(modal.getByText('Chỉnh sửa địa điểm')).toBeVisible();
    await expect(modal.getByLabel('Tên địa điểm')).toHaveValue(createdName);
    await expect(modal.getByLabel('Địa chỉ cụ thể')).toHaveValue('Nguyễn Văn Huyên, Quan Hoa, Cầu Giấy');

    const updatedDesc = 'Bảo tàng văn hóa các dân tộc Việt Nam — cập nhật bởi QA Playwright.';
    await modal.getByLabel('Mô tả tóm tắt').fill(updatedDesc);
    await modal.getByRole('button', { name: /Lưu địa điểm/i }).click();
    await expect(modal).not.toBeVisible();

    await page.reload();
    await page.getByPlaceholder('Tìm theo tên hoặc thành phố...').fill(createdName);
    await page.locator('tbody tr', { hasText: createdName }).getByRole('button', { name: /Sửa/i }).click();
    await expect(page.getByRole('dialog').getByLabel('Mô tả tóm tắt')).toHaveValue(updatedDesc);
    await page.locator('.ant-modal-close').first().click();

    monitor.assertClean();
  });

  test('TC-LOC-05: Xóa (vô hiệu hóa) địa điểm vừa tạo kèm Popconfirm', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    await page.getByPlaceholder('Tìm theo tên hoặc thành phố...').fill(createdName);
    const row = page.locator('tbody tr', { hasText: createdName });
    await expect(row).toBeVisible();

    await row.locator('button.ant-btn-dangerous').click();
    const popconfirm = page.locator('.ant-popconfirm');
    await expect(popconfirm).toBeVisible();
    await expect(popconfirm.getByText('Bạn có chắc chắn muốn xóa địa điểm này?')).toBeVisible();

    await popconfirm.getByRole('button', { name: 'Xóa' }).click();
    await expect(page.locator('tbody tr', { hasText: createdName })).toHaveCount(0);

    monitor.assertClean();
  });
});
