import { test, expect } from '@playwright/test';
import { ACCOUNTS, ADMIN, MOBILE, T as tr, api, formatVND, guideProfileId, isoDay, loginAdmin, loginMobile, tokenFor, visible } from './helpers';

test.describe.serial('Luồng phụ trên mobile: yêu thích, AI, huỷ/thanh toán tiếp, lịch rảnh, rút tiền, hồ sơ, phân quyền', () => {
  let tTok: string, gTok: string, GID: string, LOC: string;

  test.beforeAll(async () => {
    tTok = await tokenFor(ACCOUNTS.tourist.email);
    gTok = await tokenFor(ACCOUNTS.guide.email);
    GID = await guideProfileId(gTok);
    const locs = (await api('GET', '/locations', tTok)).data;
    LOC = (locs.locations ?? locs)[0]._id;
  });

  // The web Alert polyfill raises real dialogs: accept them so they never block or race with navigation.
  test.beforeEach(({ page }) => { page.on('dialog', (d) => d.accept().catch(() => {})); });

  const newBooking = async (dayOff = 14) =>
    (await api('POST', '/bookings', tTok, { guideId: GID, locationId: LOC, bookingDate: isoDay(dayOff), startTime: '09:00', endTime: '12:00', type: 'HOURLY' })).data;

  test('Yêu thích guide: bấm tim → lưu backend → hiện ở tab Yêu thích → bỏ thích', async ({ page }) => {
    await loginMobile(page, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    // start clean
    for (const b of (await api('GET', '/bookmarks', tTok)).data as any[]) await api('DELETE', `/bookmarks/${b._id}`, tTok);
    await page.goto(`${MOBILE}/guides/${GID}`);
    await page.getByLabel(tr('touristDiscovery_addFavorite')).locator('visible=true').first().click();
    await expect.poll(async () => ((await api('GET', '/bookmarks', tTok)).data as any[]).length, { timeout: 15000 }).toBe(1);
    await page.goto(`${MOBILE}/favorites`);
    await expect(page.getByText('Nguyễn Văn Minh').first()).toBeVisible({ timeout: 20000 });
    await page.goto(`${MOBILE}/guides/${GID}`);
    await page.getByLabel(tr('touristDiscovery_removeFavorite')).locator('visible=true').first().click();
    await expect.poll(async () => ((await api('GET', '/bookmarks', tTok)).data as any[]).length, { timeout: 15000 }).toBe(0);
  });

  test('Yêu thích địa điểm từ màn chi tiết địa điểm', async ({ page }) => {
    await loginMobile(page, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.goto(`${MOBILE}/location/${LOC}`);
    await page.getByLabel(tr('touristDiscovery_addFavorite')).locator('visible=true').first().click();
    await expect.poll(async () => ((await api('GET', '/bookmarks', tTok)).data as any[]).some((b) => b.targetType === 'location'), { timeout: 15000 }).toBe(true);
  });

  test('Chatbot AI: gửi câu hỏi → nhận trả lời từ backend', async ({ page }) => {
    await loginMobile(page, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.goto(`${MOBILE}/ai-recommend`);
    const box = page.locator(`input[placeholder="${tr('authProfile_chatPlaceholder')}"]`).locator('visible=true').first();
    await box.fill(tr('authProfile_faq1'));
    const reply = page.waitForResponse((r) => r.url().includes('/ai/chatbot') && r.status() === 200, { timeout: 30000 });
    await page.getByLabel(tr('authProfile_sendMessage')).locator('visible=true').first().click();
    await reply;
    await expect(page.getByText(tr('authProfile_faq1')).first()).toBeVisible();
  });

  test('Gợi ý địa điểm bằng AI: nhập sở thích → hiện danh sách gợi ý', async ({ page }) => {
    await loginMobile(page, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.goto(`${MOBILE}/ai-places`);
    await page.locator('textarea').locator('visible=true').first().fill('Tôi thích ẩm thực địa phương và phố cổ');
    const reply = page.waitForResponse((r) => r.url().includes('/ai/recommend') && r.status() === 200, { timeout: 30000 });
    await visible(page, tr('authProfile_getSuggestions')).click();
    await reply;
  });

  test('Booking PENDING chưa trả tiền: có nút "Pay Now" → sang trang thanh toán', async ({ page }) => {
    const b = await newBooking(15);
    await loginMobile(page, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.goto(`${MOBILE}/booking/${b._id}`);
    await visible(page, tr('touristBooking_payNow')).click();
    await page.waitForURL(/booking\/payment/, { timeout: 20000 });
    await page.getByText(/^Thanh toán .* & xác nhận tour$/).locator('visible=true').first().waitFor({ timeout: 30000 });
  });

  test('Booking PENDING đã trả tiền: Tourist huỷ trên UI (kèm lý do) → CANCELLED + hoàn tiền', async ({ page }) => {
    const b = await newBooking(16);
    await api('POST', '/payments/checkout', tTok, { bookingId: b._id });
    expect((await api('POST', '/payments/confirm', tTok, { bookingId: b._id })).data.payment.status).toBe('HELD');
    await loginMobile(page, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.goto(`${MOBILE}/booking/${b._id}`);
    await expect(page.getByText(tr('touristBooking_heldWaiting')).first()).toBeVisible({ timeout: 30000 });
    await visible(page, tr('touristBooking_cancelBooking')).click();
    await page.locator(`input[placeholder="${tr('touristBooking_cancelReasonPlaceholder')}"], textarea[placeholder="${tr('touristBooking_cancelReasonPlaceholder')}"]`).locator('visible=true').first().fill('Đổi kế hoạch');
    await visible(page, tr('touristBooking_confirmCancel')).click();
    await expect.poll(async () => (await api('GET', `/bookings/${b._id}`, tTok)).data.status, { timeout: 20000 }).toBe('CANCELLED');
    expect((await api('GET', `/bookings/${b._id}`, tTok)).data.paymentStatus).toBe('REFUNDED');
  });

  test('Guide đặt lịch rảnh: chọn ngày + khung giờ → lưu → backend có lịch', async ({ page }) => {
    await loginMobile(page, ACCOUNTS.guide.email, ACCOUNTS.guide.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.goto(`${MOBILE}/schedule`);
    const day = isoDay(0).slice(0, 7) === isoDay(1).slice(0, 7) ? isoDay(1) : isoDay(0);
    await page.locator(`[data-testid$="day_${day}"]`).locator('visible=true').first().click();
    await page.getByText(/^\d{2}:\d{2} – \d{2}:\d{2}$/).locator('visible=true').first().click();
    await visible(page, tr('guideAccount_saveDay')).click();
    await expect.poll(async () => JSON.stringify((await api('GET', `/guides/${GID}/schedule`, gTok)).data), { timeout: 15000 }).toContain(day);
  });

  test('Guide sửa hồ sơ (giá/giờ) → lưu backend; Tourist thấy giá mới', async ({ page }) => {
    await loginMobile(page, ACCOUNTS.guide.email, ACCOUNTS.guide.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.goto(`${MOBILE}/profile`);
    await page.getByText(/Chỉnh sửa|Edit/).locator('visible=true').first().click();
    const rate = page.getByText(tr('guideAccount_hourlyRate')).locator('visible=true').first().locator('xpath=following::input[1]');
    await rate.fill('90000');
    await visible(page, /^(Lưu thay đổi|Save changes|Save)$/).click();
    await expect.poll(async () => (await api('GET', '/guides/me/profile', gTok)).data.hourlyRate, { timeout: 15000 }).toBe(90000);
    await api('PUT', '/guides/me/profile', gTok, { hourlyRate: 75000 }); // restore seed value
  });

  test('Ví guide: nút "Rút tiền" luôn hiện và mở màn rút tiền', async ({ page }) => {
    await loginMobile(page, ACCOUNTS.guide.email, ACCOUNTS.guide.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.goto(`${MOBILE}/wallet`);
    await visible(page, tr('guideAccount_withdrawFunds')).waitFor({ timeout: 30000 });
    await visible(page, tr('guideAccount_withdrawFunds')).click();
    await page.waitForURL(/withdraw/, { timeout: 20000 });
  });

  test('Rút tiền: gợi ý ngân hàng hiện sẵn, lọc theo chữ gõ (cả mã VCB, bỏ dấu), chạm để chọn', async ({ page }) => {
    await loginMobile(page, ACCOUNTS.guide.email, ACCOUNTS.guide.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.goto(`${MOBILE}/withdraw`);
    const bank = page.locator(`input[placeholder="${tr('guideAccount_bankNamePlaceholder')}"]`).locator('visible=true').first();
    await bank.waitFor({ timeout: 30000 });
    const chip = (name: string) => page.getByText(name, { exact: true }).locator('visible=true');

    // Empty field: the most used banks are suggested
    for (const name of ['Vietcombank', 'VietinBank', 'BIDV', 'Techcombank', 'MB Bank']) await expect(chip(name).first()).toBeVisible();

    await bank.fill('tech');
    await expect(chip('Techcombank').first()).toBeVisible();
    await expect(chip('BIDV')).toHaveCount(0);

    await bank.fill('ngoai thuong'); // former name, typed without accents
    await expect(chip('Vietcombank').first()).toBeVisible();

    await bank.fill('vcb'); // bank code
    await chip('Vietcombank').first().click();
    await expect(bank).toHaveValue('Vietcombank');
    await expect(chip('Vietcombank')).toHaveCount(0); // no need to suggest what is already chosen
  });

  test('Guide rút tiền trên UI → Admin thấy & duyệt trên web → trạng thái hoàn thành', async ({ page, browser }) => {
    const before = (await api('GET', '/wallet/me', gTok)).data.balance as number;
    await loginMobile(page, ACCOUNTS.guide.email, ACCOUNTS.guide.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.goto(`${MOBILE}/withdraw`);
    await page.locator(`input[placeholder="${tr('guideAccount_bankNamePlaceholder')}"]`).locator('visible=true').first().fill('Vietcombank');
    await page.getByText(tr('guideAccount_accountNumber')).locator('visible=true').first().locator('xpath=following::input[1]').fill('0123456789');
    await page.locator(`input[placeholder="${tr('guideAccount_accountHolderPlaceholder')}"]`).locator('visible=true').first().fill('NGUYEN VAN MINH');
    await page.locator(`input[placeholder="${tr('guideAccount_minPlaceholder', { amount: formatVND(200000) })}"]`).locator('visible=true').first().fill('250000');
    await visible(page, tr('guideAccount_submitRequest')).click();
    await expect.poll(async () => (await api('GET', '/wallet/me', gTok)).data.balance, { timeout: 15000 }).toBe(before - 250000);

    const admin = await browser.newContext({ viewport: { width: 1360, height: 800 } });
    const A = await admin.newPage();
    await loginAdmin(A);
    await A.goto(`${ADMIN}/reports`);
    await A.locator('.ant-tabs-tab').filter({ hasText: 'Yêu cầu rút tiền của HDV' }).click();
    const row = A.locator('tbody tr', { hasText: '0123456789' }).first();
    await expect(row).toBeVisible({ timeout: 15000 });
    await row.getByRole('button', { name: /Duyệt chi/i }).click();
    await A.locator('.ant-popconfirm').getByRole('button', { name: 'Duyệt' }).click();
    await expect(row.getByText('HOÀN THÀNH')).toBeVisible({ timeout: 15000 });
    await admin.close();
    const mine = (await api('GET', '/wallet/transactions', gTok)).data as any[];
    expect(mine.find((w) => w.accountNumber === '0123456789').status).toBe('completed');
  });

  test('Chuyển ngôn ngữ EN/VI trên màn đăng nhập đổi chữ giao diện', async ({ page }) => {
    await page.goto(`${MOBILE}/login`);
    await expect(page.getByText(tr('welcomeTitle'))).toBeVisible({ timeout: 40000 });
    await page.getByText('EN', { exact: true }).locator('visible=true').first().click();
    await expect(page.getByText(tr('welcomeTitle', {}, 'en')).first()).toBeVisible();
    await page.getByText('VI', { exact: true }).locator('visible=true').first().click();
    await expect(page.getByText(tr('welcomeTitle'))).toBeVisible();
  });

  test('Phân quyền màn hình: Tourist mở màn của Guide bị chuyển về app Tourist; chưa đăng nhập bị chuyển về login', async ({ page, context }) => {
    await page.goto(`${MOBILE}/wallet`);
    await page.waitForURL(/login|splash|onboarding/, { timeout: 30000 });
    await loginMobile(page, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.goto(`${MOBILE}/wallet`);
    await expect(page.getByText(tr('guideAccount_walletEyebrow'))).toHaveCount(0, { timeout: 15000 });
    // /profile exists in both role groups: a Tourist must land on their OWN profile, not the guide's.
    await page.goto(`${MOBILE}/profile`);
    await expect(page.getByText('tourist@test.com').first()).toBeVisible({ timeout: 20000 });
    await expect(page.getByText('guide@test.com')).toHaveCount(0);
    void context;
  });

  test('Người lạ không xem được chi tiết booking của người khác (lộ số điện thoại)', async () => {
    const b = await newBooking(17);
    const stranger = await tokenFor(ACCOUNTS.tourist3.email);
    expect((await api('GET', `/bookings/${b._id}`, stranger)).status).toBe(403);
    expect((await api('GET', `/bookings/${b._id}`, tTok)).status).toBe(200);
    expect((await api('GET', `/bookings/${b._id}`, gTok)).status).toBe(200);
  });
});
