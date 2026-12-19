import fs from 'fs';
import { test, expect, type Page } from '@playwright/test';
import { attachRuntimeMonitor, authenticateAdminSession } from './fixtures/test-helpers';

/** Module 9: case biên của trang quản trị. Mỗi case có 5 trường hợp (E1.1 … E5.5). */
function cases<T>(id: string, title: string, items: ReadonlyArray<readonly [string, T]>, run: (page: Page, value: T) => Promise<void>) {
  if (items.length !== 5) throw new Error(`${id}: một case phải có đúng 5 trường hợp`);
  items.forEach(([label, value], i) => {
    test(`${id}.${i + 1} ${title} – ${label}`, async ({ page }) => { await run(page, value); });
  });
}

test.describe('Module 9: Case biên trang quản trị', () => {
  test.beforeEach(async ({ page, request }) => {
    await authenticateAdminSession(page, request);
  });

  // ---- E1: tìm không có kết quả -> trạng thái rỗng bằng tiếng Việt
  cases('TC-EDGE-01', 'Tìm không có kết quả hiển thị trạng thái rỗng bằng TIẾNG VIỆT', [
    ['người dùng: chuỗi không tồn tại', { path: '/users', box: 'Tìm tên hoặc email...', q: 'khong-ton-tai-xyz-123' }],
    ['người dùng: email sai định dạng', { path: '/users', box: 'Tìm tên hoặc email...', q: '@@@@' }],
    ['địa điểm: tên không tồn tại', { path: '/locations', box: 'Tìm theo tên hoặc thành phố...', q: 'diem-khong-co-999' }],
    ['địa điểm: thành phố không tồn tại', { path: '/locations', box: 'Tìm theo tên hoặc thành phố...', q: 'Thành phố không có thật' }],
    ['hồ sơ guide: từ khoá không tồn tại', { path: '/guides', box: 'Tìm kiếm theo tên hoặc email...', q: 'khong-co-guide-nao' }],
  ], async (page, v) => {
    const monitor = attachRuntimeMonitor(page);
    await page.goto(v.path);
    const search = page.getByPlaceholder(v.box);
    await search.fill(v.q);
    await expect(page.locator('tbody tr.ant-table-row')).toHaveCount(0, { timeout: 10000 });
    await expect(page.locator('.ant-empty').first()).toBeVisible();
    await expect(page.locator('.ant-empty').first()).not.toContainText(/No data|No Data/);
    await search.fill('');
    monitor.assertClean();
  });

  // ---- E2: ký tự đặc biệt khi tìm kiếm không gây lỗi
  cases('TC-EDGE-02', 'Ký tự đặc biệt trong ô tìm không gây lỗi', [
    ['ngoặc và sao "(*["', '(*['],
    ['gạch chéo ngược "\\"', '\\'],
    ['biểu thức ".+"', '.+'],
    ['ký tự "$^"', '$^'],
    ['câu lệnh kiểu SQL "\' OR 1=1 --"', "' OR 1=1 --"],
  ], async (page, q) => {
    const monitor = attachRuntimeMonitor(page);
    await page.goto('/users');
    await page.getByPlaceholder('Tìm tên hoặc email...').fill(q);
    await page.waitForTimeout(1000);
    await expect(page.getByText(/Danh bạ người dùng/)).toBeVisible();
    await page.getByPlaceholder('Tìm tên hoặc email...').fill('sarah@test.com'); // the page still works afterwards
    await expect(page.locator('tbody tr.ant-table-row', { hasText: 'sarah@test.com' })).toBeVisible();
    monitor.assertClean();
  });

  // ---- E3: lọc booking theo từng trạng thái
  cases('TC-EDGE-03', 'Lọc booking chỉ hiện đúng trạng thái đã chọn', [
    ['Chờ duyệt', 'Chờ duyệt'],
    ['Đã xác nhận', 'Đã xác nhận'],
    ['Hoàn thành', 'Hoàn thành'],
    ['Đã hủy', 'Đã hủy'],
    ['Bị từ chối', 'Bị từ chối'],
  ], async (page, label) => {
    const monitor = attachRuntimeMonitor(page);
    await page.goto('/bookings');
    await page.locator('.ant-select').first().click();
    await page.locator('.ant-select-item-option-content').getByText(label, { exact: true }).click();
    await page.waitForTimeout(800);
    const rows = page.locator('tbody tr.ant-table-row');
    const count = await rows.count();
    for (let i = 0; i < count; i++) await expect(rows.nth(i).locator('.ant-tag').filter({ hasText: label }).first()).toBeVisible();
    await page.getByRole('button', { name: /Làm mới/ }).click(); // refreshing keeps the filter and does not fail
    await page.waitForTimeout(800);
    const after = page.locator('tbody tr.ant-table-row');
    for (let i = 0; i < await after.count(); i++) await expect(after.nth(i)).toContainText(label);
    monitor.assertClean();
  });

  // ---- E4: file CSV báo cáo
  const downloadCsv = async (page: Page) => {
    await page.goto('/reports');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /Xuất file CSV/i }).click();
    const download = await downloadPromise;
    return { name: download.suggestedFilename(), buf: fs.readFileSync((await download.path())!) };
  };
  cases('TC-EDGE-04', 'File CSV báo cáo đúng định dạng và đơn vị VNĐ', [
    ['tên tệp đúng', async (page: Page) => { expect((await downloadCsv(page)).name).toBe('bao-cao-tai-chinh-localmate.csv'); }],
    ['có dấu BOM UTF-8 để Excel hiện đúng tiếng Việt', async (page: Page) => { const { buf } = await downloadCsv(page); expect([buf[0], buf[1], buf[2]]).toEqual([0xef, 0xbb, 0xbf]); }],
    ['tiêu đề cột dùng đơn vị (₫)', async (page: Page) => { const c = (await downloadCsv(page)).buf.toString('utf8'); expect(c).toContain('(₫)'); }],
    ['không còn đơn vị "$"', async (page: Page) => { const c = (await downloadCsv(page)).buf.toString('utf8'); expect(c).not.toContain('($)'); }],
    ['tiêu đề tiếng Việt: Tháng, Tổng doanh thu, Hoa hồng sàn', async (page: Page) => {
      const c = (await downloadCsv(page)).buf.toString('utf8');
      for (const word of ['Tháng', 'Tổng doanh thu', 'Hoa hồng sàn']) expect(c).toContain(word);
    }],
  ], async (page, check) => {
    const monitor = attachRuntimeMonitor(page);
    await check(page);
    monitor.assertClean();
  });

  // ---- E5: hiển thị tiền và chữ trên các trang
  const ENGLISH = /\b(Dashboard|Revenue|Search|Submit|Cancel|Loading|Status|Actions|Total|Users)\b/;
  cases('TC-EDGE-05', 'Trang không còn "$" và không còn chữ tiếng Anh thông thường', [
    ['Tổng quan', '/'],
    ['Báo cáo tài chính', '/reports'],
    ['Quản lý đặt tour', '/bookings'],
    ['Người dùng', '/users'],
    ['Duyệt hướng dẫn viên', '/guides'],
  ], async (page, path) => {
    const monitor = attachRuntimeMonitor(page);
    await page.goto(path);
    await page.waitForTimeout(1800);
    const body = await page.locator('body').innerText();
    expect(body).not.toMatch(/\$\s?\d/);
    expect(body).not.toMatch(ENGLISH);
    if (path === '/' || path === '/reports') {
      await expect(page.locator('body')).toContainText('₫');
      await expect(page.locator('.recharts-xAxis').first()).toContainText(/T\d{1,2}/);
    }
    monitor.assertClean();
  });
});
