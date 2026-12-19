import { test, expect } from '@playwright/test';
import { ACCOUNTS, MOBILE, T as tr, api, guideProfileId, isoDay, loginMobile, tokenFor, visible, withAmount } from './helpers';

/** Native alerts are re-created on web (lib/webAlert.ts), so confirmations and messages can be tested too. */
test.describe('Hộp thoại xác nhận & phiên đăng nhập', () => {
  test('Tourist đăng xuất: hộp thoại xác nhận → về màn đăng nhập, token bị xoá', async ({ page }) => {
    await loginMobile(page, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.goto(`${MOBILE}/profile`);
    await visible(page, 'Đăng xuất').waitFor({ timeout: 30000 });

    // Cancel keeps the session
    page.once('dialog', (d) => d.dismiss());
    await visible(page, 'Đăng xuất').click();
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => window.localStorage.getItem('secure_accessToken'))).not.toBeNull();

    // Accept signs out
    page.once('dialog', (d) => d.accept());
    await visible(page, 'Đăng xuất').click();
    await page.waitForURL(/login|splash|onboarding/, { timeout: 20000 });
    expect(await page.evaluate(() => window.localStorage.getItem('secure_accessToken'))).toBeNull();
  });

  test('Guide đăng xuất → về màn đăng nhập; mở lại URL của Guide bị chặn', async ({ page }) => {
    await loginMobile(page, ACCOUNTS.guide.email, ACCOUNTS.guide.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.goto(`${MOBILE}/profile`);
    await visible(page, 'Đăng xuất').waitFor({ timeout: 30000 });
    page.once('dialog', (d) => d.accept());
    await visible(page, 'Đăng xuất').click();
    await page.waitForURL(/login|splash|onboarding/, { timeout: 20000 });
    await page.goto(`${MOBILE}/wallet`);
    await page.waitForURL(/login|splash|onboarding/, { timeout: 20000 });
    await expect(page.getByText(tr('guideAccount_walletEyebrow'))).toHaveCount(0);
  });

  test('Đăng nhập sai mật khẩu hiện thông báo lỗi "Login Failed"', async ({ page }) => {
    let message = '';
    page.on('dialog', async (d) => { message = d.message(); await d.accept(); });
    await loginMobile(page, ACCOUNTS.tourist.email, 'sai-mat-khau-123');
    await expect.poll(() => message, { timeout: 15000 }).toContain(tr('authProfile_loginFailed'));
    expect(page.url()).toContain('/login');
  });

  test('Thanh toán xong: hiện "Payment Successful" rồi chuyển về Chuyến đi', async ({ page }) => {
    const tTok = await tokenFor(ACCOUNTS.tourist.email);
    const GID = await guideProfileId(await tokenFor(ACCOUNTS.guide.email));
    const b = (await api('POST', '/bookings', tTok, { guideId: GID, bookingDate: isoDay(40), startTime: '09:00', endTime: '12:00', type: 'HOURLY' })).data;
    await loginMobile(page, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    let message = '';
    page.on('dialog', async (d) => { message = d.message(); await d.accept(); });
    await page.goto(`${MOBILE}/booking/payment?bookingId=${b._id}`);
    await visible(page, withAmount('touristBooking_payConfirm')).click();
    await expect.poll(() => message, { timeout: 20000 }).toContain(tr('touristBooking_paymentSuccessTitle'));
    await page.waitForURL(/history/, { timeout: 20000 });
    expect((await api('GET', `/bookings/${b._id}`, tTok)).data.paymentStatus).toBe('HELD');
  });

  test('Đặt trùng giờ guide đã nhận: Tourist thấy lý do rõ ràng', async ({ page }) => {
    const tTok = await tokenFor(ACCOUNTS.tourist.email);
    const gTok = await tokenFor(ACCOUNTS.guide.email);
    const GID = await guideProfileId(gTok);
    const day = isoDay(45);
    const first = (await api('POST', '/bookings', tTok, { guideId: GID, bookingDate: day, startTime: '09:00', endTime: '12:00', type: 'HOURLY' })).data;
    expect((await api('PUT', `/bookings/${first._id}/confirm`, gTok)).status).toBe(200);

    await loginMobile(page, ACCOUNTS.tourist2.email, ACCOUNTS.tourist2.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    let message = '';
    page.on('dialog', async (d) => { message = d.message(); await d.accept(); });
    await page.goto(`${MOBILE}/booking/create?guideId=${GID}`);
    await visible(page, tr('touristBooking_selectDate')).waitFor({ timeout: 30000 });
    const d = new Date(day + 'T00:00:00Z');
    // Date is ~45 days out: move the calendar forward until the day is shown.
    for (let i = 0; i < 3 && !(await page.locator(`[data-testid$="day_${day}"]`).locator('visible=true').count()); i++) {
      await page.getByTestId('undefined.header.rightArrow').locator('visible=true').first().click();
    }
    await page.locator(`[data-testid$="day_${day}"]`).locator('visible=true').first().click();
    await visible(page, withAmount('touristBooking_proceedToPayment')).click();
    // The backend message is shown in Vietnamese: "Hướng dẫn viên đã có lịch vào khung giờ này…"
    await expect.poll(() => message, { timeout: 20000 }).toMatch(/đã có lịch/);
    void d;
  });

  test('Chat ngay sau đăng nhập (không tải lại trang): socket tự kết nối, tin gửi hiện ngay, tin nhận được theo thời gian thực', async ({ page }) => {
    const tTok = await tokenFor(ACCOUNTS.tourist.email);
    const gTok = await tokenFor(ACCOUNTS.guide.email);

    // Sign in through the UI and move around ONLY with in-app navigation (no page reload).
    await loginMobile(page, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    await page.getByText(tr('navBookings'), { exact: true }).locator('visible=true').first().click();
    await visible(page, tr('status_CONFIRMED'), { exact: true }).click(); // filter chip
    await page.getByText('Nhắn tin', { exact: true }).locator('visible=true').first().click(); // "Chat" button of a list item
    await page.waitForURL(/\/chat\//, { timeout: 20000 });
    const bookingId = page.url().split('/chat/')[1].split(/[?#]/)[0];

    await expect(page.getByText(tr('touristBooking_live'))).toBeVisible({ timeout: 20000 });
    const box = page.locator(`input[placeholder="${tr('touristBooking_typeMessage')}"]`).locator('visible=true').first();
    await box.fill('Tin nhắn gửi ngay sau khi đăng nhập');
    await page.getByLabel(tr('touristBooking_sendMessage')).locator('visible=true').first().click();
    await expect(page.getByText('Tin nhắn gửi ngay sau khi đăng nhập').locator('visible=true').first()).toBeVisible({ timeout: 10000 });
    // shown once, and saved on the server
    await expect(page.getByText('Tin nhắn gửi ngay sau khi đăng nhập')).toHaveCount(1);
    const saved = (await api('GET', `/chat/${bookingId}/messages`, tTok)).data as any[];
    expect(saved.some((m) => m.text === 'Tin nhắn gửi ngay sau khi đăng nhập')).toBe(true);

    // The guide answers (through the API): the open chat receives it live over the socket.
    await api('POST', `/chat/${bookingId}/messages`, gTok, { text: 'Guide trả lời ngay' });
    await expect(page.getByText('Guide trả lời ngay').locator('visible=true').first()).toBeVisible({ timeout: 10000 });
  });
});
