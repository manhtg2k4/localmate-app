import { test, expect } from '@playwright/test';
import { ADMIN, ID_PHOTO, T as tr, loginAdmin, mobilePage, registerMobile, visible, MOBILE } from './helpers';

test('Guide mới: đăng ký → nộp hồ sơ + giấy tờ → Admin duyệt → vào app → Tourist thấy guide', async ({ browser }) => {
  const stamp = Date.now();
  const name = `E2E Guide ${stamp}`;
  const { ctx: gCtx, page: G } = await mobilePage(browser);
  const { ctx: tCtx, page: T } = await mobilePage(browser);
  const aCtx = await browser.newContext({ viewport: { width: 1360, height: 800 } });
  const A = await aCtx.newPage();

  await test.step('Đăng ký Guide → sang màn chờ duyệt', async () => {
    await registerMobile(G, { name, email: `e2e.guide.${stamp}@test.com`, role: 'GUIDE' });
    await G.waitForURL(/pending/, { timeout: 40000 });
  });

  await test.step('Guide điền hồ sơ, upload ảnh giấy tờ và gửi', async () => {
    await G.locator('textarea').locator('visible=true').first().fill('Hướng dẫn viên ẩm thực Hà Nội');
    await G.locator(`input[placeholder="${tr('guideBooking_languagesPlaceholder')}"]`).fill('Tiếng Việt, Tiếng Anh');
    await G.locator(`input[placeholder="${tr('guideBooking_areasPlaceholder')}"]`).fill('Hà Nội');
    const nums = G.locator('input[inputmode="numeric"]');
    await nums.nth(0).fill('20'); await nums.nth(1).fill('120'); await nums.nth(2).fill('3');
    const [chooser] = await Promise.all([G.waitForEvent('filechooser'), G.getByLabel(tr('guideBooking_addPhoto')).locator('visible=true').first().click()]);
    await chooser.setFiles(ID_PHOTO);
    await visible(G, tr('guideBooking_submit')).click();
    await expect(G.getByText(tr('guideBooking_submittedDocs')).first()).toBeVisible({ timeout: 20000 });
  });

  await test.step('Admin thấy hồ sơ trong hàng chờ và bấm Duyệt', async () => {
    await loginAdmin(A);
    await A.goto(`${ADMIN}/guides`);
    const row = A.locator('tr', { hasText: name });
    await row.waitFor({ timeout: 20000 });
    await row.getByRole('button', { name: /Duyệt/ }).filter({ hasNotText: /Xem/ }).first().click();
    await expect(A.locator('tr', { hasText: name })).toHaveCount(0, { timeout: 15000 });
  });

  await test.step('Guide được vào app Guide sau khi duyệt', async () => {
    await G.goto(MOBILE + '/');
    await G.waitForURL((u) => !/pending|login/.test(u.pathname), { timeout: 40000 });
    await G.waitForSelector('[role=tab]', { timeout: 30000 });
  });

  await test.step('Tourist tìm thấy guide mới trong danh sách', async () => {
    await T.goto(MOBILE + '/login');
    await T.locator('input[placeholder="name@example.com"]').fill('tourist@test.com');
    await T.locator('input[placeholder="••••••••"]').fill('password123');
    await T.getByText('Đăng nhập', { exact: true }).last().click();
    await T.waitForSelector('[role=tab]', { timeout: 40000 });
    await T.goto(MOBILE + '/guides');
    await expect(T.getByText(name).first()).toBeVisible({ timeout: 30000 });
  });

  await Promise.all([gCtx.close(), tCtx.close(), aCtx.close()]);
});
