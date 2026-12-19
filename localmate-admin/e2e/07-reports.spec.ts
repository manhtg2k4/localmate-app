import { test, expect } from '@playwright/test';
import fs from 'fs';
import { attachRuntimeMonitor, authenticateAdminSession } from './fixtures/test-helpers';

test.describe('Module 7: Báo cáo Tài chính & Yêu cầu Rút tiền (Reports & Withdrawals)', () => {

  test.beforeEach(async ({ page, request }) => {
    await authenticateAdminSession(page, request);
    await page.goto('/reports');
  });

  test('TC-REP-01: Hiển thị KPI tài chính, biểu đồ & bảng tháng đúng chuẩn tiếng Việt', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    await expect(page.getByText('Báo cáo tài chính & Quản lý rút tiền')).toBeVisible();
    await expect(page.getByText('Tổng doanh thu gộp')).toBeVisible();
    await expect(page.getByText('Hoa hồng sàn', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Tổng số lượt đặt tour')).toBeVisible();
    await expect(page.getByText('Giá trị đơn trung bình')).toBeVisible();

    await expect(page.locator('.recharts-wrapper').first()).toBeVisible();
    await expect(page.locator('.recharts-wrapper').nth(1)).toBeVisible();

    // Bảng tháng không được hiển thị trộn lẫn "Tháng Jan/2026"
    const monthlyCard = page.locator('.ant-card', { hasText: 'Chi tiết tài chính theo từng tháng' });
    await expect(monthlyCard).toBeVisible();
    await expect(monthlyCard).not.toContainText(/Tháng (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\//);

    monitor.assertClean();
  });

  test('TC-REP-02: Xuất file CSV tài chính kèm UTF-8 BOM & dữ liệu hợp lệ', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    const exportBtn = page.getByRole('button', { name: /Xuất file CSV/i });
    await expect(exportBtn).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await exportBtn.click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('bao-cao-tai-chinh-localmate.csv');
    const filePath = await download.path();
    expect(filePath).toBeTruthy();

    const buf = fs.readFileSync(filePath!);
    // Kiểm tra UTF-8 BOM (EF BB BF) giúp Excel hiển thị đúng tiếng Việt
    expect(buf[0]).toBe(0xef);
    expect(buf[1]).toBe(0xbb);
    expect(buf[2]).toBe(0xbf);
    const content = buf.toString('utf8');
    expect(content).toContain('Tháng');
    expect(content).toContain('Tổng doanh thu');

    monitor.assertClean();
  });

  test('TC-REP-03: Chuyển tab Yêu cầu rút tiền & hiển thị danh sách thật từ DB', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    const withdrawalTab = page.locator('.ant-tabs-tab').filter({ hasText: 'Yêu cầu rút tiền của HDV' });
    await withdrawalTab.click();

    await expect(page.getByText('Nguyễn Văn Minh')).toBeVisible();
    await expect(page.getByText('Vietcombank')).toBeVisible();
    await expect(page.getByText('Lê Thị Thu Hương')).toBeVisible();
    await expect(page.getByText('Techcombank')).toBeVisible();

    monitor.assertClean();
  });

  test('TC-REP-04: Phê duyệt yêu cầu rút tiền (Duyệt chi) cập nhật DB', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    await page.locator('.ant-tabs-tab').filter({ hasText: 'Yêu cầu rút tiền của HDV' }).click();

    const row = page.locator('tbody tr', { hasText: 'Nguyễn Văn Minh' });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: /Duyệt chi/i }).click();

    const popconfirm = page.locator('.ant-popconfirm');
    await expect(popconfirm).toBeVisible();
    await popconfirm.getByRole('button', { name: 'Duyệt' }).click();

    await expect(page.getByText('Đã phê duyệt và xử lý chuyển tiền thành công!')).toBeVisible();
    await expect(row.getByText('HOÀN THÀNH')).toBeVisible();

    monitor.assertClean();
  });

  test('TC-REP-05: Từ chối yêu cầu rút tiền (kiểm tra validation rỗng & hoàn tiền ví)', async ({ page }) => {
    const monitor = attachRuntimeMonitor(page);

    await page.locator('.ant-tabs-tab').filter({ hasText: 'Yêu cầu rút tiền của HDV' }).click();

    const row = page.locator('tbody tr', { hasText: 'Lê Thị Thu Hương' });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: /Từ chối/i }).click();

    const modal = page.getByRole('dialog');
    await expect(modal.locator('.ant-modal-title').getByText('Từ chối yêu cầu rút tiền')).toBeVisible();

    // Submit rỗng phải cảnh báo
    await modal.getByRole('button', { name: /Xác nhận & Hoàn tiền vào ví/i }).click();
    await expect(page.getByText('Vui lòng cung cấp lý do từ chối yêu cầu rút tiền')).toBeVisible();

    await modal.locator('textarea').fill('Tên chủ tài khoản ngân hàng chưa khớp hồ sơ xác minh KYC.');
    await modal.getByRole('button', { name: /Xác nhận & Hoàn tiền vào ví/i }).click();

    await expect(page.getByText(/Đã từ chối rút tiền/)).toBeVisible();
    await expect(modal).not.toBeVisible();
    await expect(row.getByText('TỪ CHỐI')).toBeVisible();

    monitor.assertClean();
  });
});
