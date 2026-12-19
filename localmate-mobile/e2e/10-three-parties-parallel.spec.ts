import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { ACCOUNTS, ADMIN, MOBILE, T as tr, api, formatVND, guideProfileId, isoDay, loginAdmin, loginMobile, tokenFor, visible, withAmount } from './helpers';

/**
 * THREE parties at the same time, each in its own isolated session and all acting in parallel:
 *   T = tourist (Kenji, mobile), G = guide (Thảo, mobile), A = admin (web).
 * Whoever acts, the others must see it live (no reload after sign-in): booking + payment, withdrawal requests,
 * the admin paying / rejecting them, the admin approving another guide, blocking the tourist (signed out at once),
 * accepting, chat and completion. Headless, nothing is clicked on the user's screen.
 */
test.describe.serial('3 bên song song: Du khách + Hướng dẫn viên + Quản trị viên cùng thao tác, thấy nhau theo thời gian thực', () => {
  const tourist = { email: ACCOUNTS.tourist3.email, password: ACCOUNTS.tourist3.password, name: 'Kenji Sato' };
  const guide = { email: 'thao@test.com', password: 'password123' };

  let ctxs: BrowserContext[] = [];
  let T: Page, G: Page, A: Page;
  let GID = '', tTok = '', gTok = '', adminTok = '', bookingId = '';
  let startBalance = 0, completedBefore = 0;

  const day = () => (isoDay(3).slice(0, 7) === isoDay(0).slice(0, 7) ? isoDay(3) : isoDay(0));
  const go = (page: Page, path: string) =>
    page.evaluate((p) => {
      window.history.pushState({}, '', p);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);

  const withdrawals = async () => (await api('GET', '/wallet/transactions', gTok)).data as any[];

  async function bookAndPay(page: Page) {
    await go(page, `/guides/${GID}`);
    await visible(page, tr('touristDiscovery_bookThisGuide')).click();
    await visible(page, tr('touristBooking_selectDate')).waitFor({ timeout: 30000 });
    await page.locator(`[data-testid$="day_${day()}"]`).locator('visible=true').first().click();
    await page.locator('input[placeholder="09:00"]').locator('visible=true').first().fill('08:00');
    await page.locator('input[placeholder="12:00"]').locator('visible=true').first().fill('11:00');
    await visible(page, withAmount('touristBooking_proceedToPayment')).click();
    await page.waitForURL(/booking\/payment/, { timeout: 30000 });
    await visible(page, withAmount('touristBooking_payConfirm')).click();
  }

  async function requestWithdrawal(page: Page, bankQuery: string, bankChip: string, account: string, holder: string, amount: number) {
    await go(page, '/withdraw');
    const bank = page.locator(`input[placeholder="${tr('guideAccount_bankNamePlaceholder')}"]`).locator('visible=true').first();
    await bank.waitFor({ timeout: 30000 });
    await bank.fill(bankQuery);
    await page.getByText(bankChip, { exact: true }).locator('visible=true').first().click(); // bank suggestion
    await page.getByText(tr('guideAccount_accountNumber')).locator('visible=true').first().locator('xpath=following::input[1]').fill(account);
    await page.locator(`input[placeholder="${tr('guideAccount_accountHolderPlaceholder')}"]`).locator('visible=true').first().fill(holder);
    await page.locator(`input[placeholder="${tr('guideAccount_minPlaceholder', { amount: formatVND(200000) })}"]`).locator('visible=true').first().fill(String(amount));
    await visible(page, tr('guideAccount_submitRequest')).click();
    // wait until it is saved and the app has left the form (it goes back by itself), before the next action
    await expect.poll(async () => (await withdrawals()).some((w) => w.accountNumber === account), { timeout: 20000 }).toBe(true);
    await page.waitForURL((u) => !/withdraw/.test(u.pathname), { timeout: 15000 }).catch(() => {});
  }

  async function adminWithdrawalRow(account: string) {
    await A.goto(`${ADMIN}/reports`);
    await A.locator('.ant-tabs-tab').filter({ hasText: 'Yêu cầu rút tiền của HDV' }).click();
    const row = A.locator('tbody tr', { hasText: account }).first();
    await expect(row).toBeVisible({ timeout: 20000 });
    return row;
  }

  test.beforeAll(async ({ browser }) => {
    const open = async (width: number) => {
      const ctx = await browser.newContext({ viewport: { width, height: 844 }, baseURL: MOBILE });
      const page = await ctx.newPage();
      page.on('dialog', (d) => d.accept().catch(() => {}));
      ctxs.push(ctx);
      return page;
    };
    [T, G, A] = await Promise.all([open(390), open(390), open(1360)]);
    gTok = await tokenFor(guide.email);
    tTok = await tokenFor(tourist.email);
    adminTok = await tokenFor(ACCOUNTS.admin.email, ACCOUNTS.admin.password);
    GID = await guideProfileId(gTok);
    startBalance = (await api('GET', '/wallet/me', gTok)).data.balance as number;
    completedBefore = (await api('GET', '/admin/dashboard', adminTok)).data.completedBookings as number;
  });
  test.afterAll(async () => { await Promise.all(ctxs.map((c) => c.close())); });

  test('1. Ba bên đăng nhập CÙNG LÚC', async () => {
    await Promise.all([
      loginMobile(T, tourist.email, tourist.password),
      loginMobile(G, guide.email, guide.password),
      loginAdmin(A),
    ]);
    await Promise.all([T.waitForSelector('[role=tab]', { timeout: 60000 }), G.waitForSelector('[role=tab]', { timeout: 60000 })]);
    await expect(A.getByText('Tổng quan').first()).toBeVisible();
  });

  test('2. CÙNG LÚC: khách đặt + thanh toán | guide gửi 2 yêu cầu rút tiền (chọn ngân hàng gợi ý) | admin duyệt hồ sơ một guide khác', async () => {
    await Promise.all([
      bookAndPay(T),
      (async () => {
        await requestWithdrawal(G, 'vcb', 'Vietcombank', '1111111111', 'VU PHUONG THAO', 300000);
        await requestWithdrawal(G, 'mb', 'MB Bank', '2222222222', 'VU PHUONG THAO', 250000);
      })(),
      (async () => {
        await A.goto(`${ADMIN}/guides`);
        const row = A.locator('tr', { hasText: 'Hoàng Quốc Bảo' });
        await expect(row).toBeVisible({ timeout: 20000 });
        await row.getByRole('button', { name: /Duyệt/ }).filter({ hasNotText: /Xem/ }).first().click();
        await expect(A.locator('tr', { hasText: 'Hoàng Quốc Bảo' })).toHaveCount(0, { timeout: 15000 });
      })(),
    ]);

    // all three effects landed, none got lost or mixed up
    await expect.poll(async () => Boolean(((await api('GET', '/bookings?limit=100', tTok)).data as any[]).find((b) => b.guideId?._id === GID && b.startTime === '08:00')), { timeout: 20000 }).toBe(true);
    const b = ((await api('GET', '/bookings?limit=100', tTok)).data as any[]).find((x) => x.guideId?._id === GID && x.startTime === '08:00');
    bookingId = b._id;
    await expect.poll(async () => (await api('GET', `/bookings/${bookingId}`, tTok)).data.paymentStatus, { timeout: 20000 }).toBe('HELD');
    expect(b.totalAmount).toBe(195000); // 3 h x 65.000
    expect(b.platformFee).toBe(48750); // 25%
    await expect.poll(async () => (await withdrawals()).filter((w) => ['1111111111', '2222222222'].includes(w.accountNumber)).length, { timeout: 20000 }).toBe(2);
    expect((await withdrawals()).every((w) => !['1111111111', '2222222222'].includes(w.accountNumber) || w.status === 'pending')).toBe(true);
    expect((await api('GET', '/wallet/me', gTok)).data.balance).toBe(startBalance - 550000);
    expect(((await api('GET', '/admin/guides/pending', adminTok)).data as any[]).some((g) => g.userId?.email === 'pending1@test.com')).toBe(false);
  });

  test('3. CÙNG LÚC: admin duyệt chi 1 yêu cầu và từ chối 1 yêu cầu | guide đang xem ví | khách xem booking chờ xác nhận', async () => {
    await go(G, '/wallet');
    await visible(G, tr('guideAccount_withdrawFunds'), { exact: true }).waitFor({ timeout: 30000 });
    await go(T, `/booking/${bookingId}`);
    await expect(T.getByText(tr('status_PENDING'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });

    await (async () => {
      // admin pays the first request
      let row = await adminWithdrawalRow('1111111111');
      await row.getByRole('button', { name: /Duyệt chi/i }).click();
      await A.locator('.ant-popconfirm').getByRole('button', { name: 'Duyệt' }).click();
      await expect(row.getByText('HOÀN THÀNH')).toBeVisible({ timeout: 15000 });
      // ... and rejects the second one with a reason
      row = await adminWithdrawalRow('2222222222');
      await row.getByRole('button', { name: /Từ chối/i }).click();
      const modal = A.getByRole('dialog');
      await modal.locator('textarea').fill('Tên chủ tài khoản chưa khớp hồ sơ.');
      await modal.getByRole('button', { name: /Xác nhận & Hoàn tiền vào ví/i }).click();
      await expect(row.getByText('TỪ CHỐI')).toBeVisible({ timeout: 15000 });
    })();

    // The guide's open wallet updated by itself: the rejected 250.000 ₫ is back, history shows both decisions.
    await expect(G.getByText(formatVND(startBalance - 300000)).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
    await expect(G.getByText(tr('withdraw_completed'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
    await expect(G.getByText(tr('withdraw_rejected'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
    expect((await api('GET', '/wallet/me', gTok)).data.balance).toBe(startBalance - 300000);
  });

  test('4. CÙNG LÚC: guide nhận yêu cầu | admin xem danh sách booking | khách thấy "Đã xác nhận" ngay', async () => {
    await Promise.all([
      (async () => {
        await go(G, `/bookings/${bookingId}`);
        await visible(G, tr('guideBooking_acceptRequest')).click();
      })(),
      (async () => {
        await A.goto(`${ADMIN}/bookings`);
        await expect(A.getByText('Kenji Sato').first()).toBeVisible({ timeout: 20000 });
      })(),
    ]);
    await expect(T.getByText(tr('status_CONFIRMED'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
    await A.reload(); // admin refreshes and sees the new status
    const adminRow = A.locator('tbody tr', { hasText: bookingId.slice(-6).toUpperCase() });
    await expect(adminRow.getByText(/Đã xác nhận/)).toBeVisible({ timeout: 20000 });
  });

  test('5. Khách và guide nhắn tin CÙNG LÚC trong lúc admin theo dõi', async () => {
    await Promise.all([go(T, `/chat/${bookingId}`), go(G, `/chat/${bookingId}`)]);
    const box = `input[placeholder="${tr('touristBooking_typeMessage')}"]`;
    await Promise.all([T.locator(box).locator('visible=true').first().waitFor({ timeout: 30000 }), G.locator(box).locator('visible=true').first().waitFor({ timeout: 30000 })]);
    await Promise.all([expect(T.getByText(tr('touristBooking_live'))).toBeVisible({ timeout: 20000 }), expect(G.getByText(tr('touristBooking_live'))).toBeVisible({ timeout: 20000 })]);
    await T.locator(box).locator('visible=true').first().fill('Khách: sáng mai 8h gặp nhau nhé!');
    await G.locator(box).locator('visible=true').first().fill('Guide: ok bạn, mình có mặt đúng giờ!');
    await Promise.all([
      T.getByLabel(tr('touristBooking_sendMessage')).locator('visible=true').first().click(),
      G.getByLabel(tr('touristBooking_sendMessage')).locator('visible=true').first().click(),
    ]);
    for (const page of [T, G]) {
      await expect(page.getByText('Khách: sáng mai 8h gặp nhau nhé!')).toHaveCount(1, { timeout: 15000 });
      await expect(page.getByText('Guide: ok bạn, mình có mặt đúng giờ!')).toHaveCount(1, { timeout: 15000 });
    }
  });

  test('6. Admin KHOÁ tài khoản khách đang dùng app → khách bị đăng xuất NGAY; mở khoá → khách đăng nhập lại được', async () => {
    await go(T, '/history'); // tourist is active in the app
    await expect(T.getByText(tr('navBookings')).first()).toBeVisible();

    await A.goto(`${ADMIN}/users`);
    await A.getByPlaceholder('Tìm tên hoặc email...').fill(tourist.email);
    const row = A.locator('tbody tr', { hasText: tourist.email });
    await expect(row).toBeVisible({ timeout: 20000 });
    await row.getByRole('button', { name: 'Khóa' }).click();
    await A.locator('.ant-modal-confirm').getByRole('button', { name: 'Xác nhận khóa' }).click();
    await expect(row.getByText('ĐÃ KHÓA')).toBeVisible({ timeout: 15000 });

    // pushed live: no click, no reload on the tourist's side
    await T.waitForURL(/login|splash|onboarding/, { timeout: 20000 });
    expect((await api('POST', '/auth/login', null, { email: tourist.email, password: tourist.password })).status).toBe(401);

    await row.getByRole('button', { name: 'Mở khóa' }).click();
    await expect(row.getByText('HOẠT ĐỘNG')).toBeVisible({ timeout: 15000 });
    await loginMobile(T, tourist.email, tourist.password);
    await T.waitForSelector('[role=tab]', { timeout: 40000 });
  });

  test('7. Guide hoàn thành → khách thấy "Hoàn thành" + đánh giá; admin thấy số liệu tăng; tiền các bên khớp nhau', async () => {
    const pendingBefore = (await api('GET', '/wallet/me', gTok)).data.pendingBalance as number;
    await go(T, `/booking/${bookingId}`);
    await expect(T.getByText(tr('status_CONFIRMED'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });

    await go(G, `/bookings/${bookingId}`);
    await visible(G, tr('guideBooking_markCompleted')).click();
    await expect(T.getByText(tr('status_COMPLETED'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
    await expect(visible(T, tr('touristBooking_writeReview'))).toBeVisible({ timeout: 20000 });

    await visible(T, tr('touristBooking_writeReview')).click();
    await visible(T, tr('touristBooking_submitReview')).waitFor({ timeout: 30000 });
    await T.getByLabel(tr('touristBooking_starsLabel', { count: 5 }), { exact: true }).locator('visible=true').first().click();
    await T.locator('textarea').locator('visible=true').first().fill('Ba bên cùng lúc: mọi thứ khớp!');
    await visible(T, tr('touristBooking_submitReview')).click();
    await expect.poll(async () => JSON.stringify((await api('GET', `/reviews/guide/${GID}`, tTok)).data), { timeout: 20000 }).toContain('Ba bên cùng lúc');

    // money agrees everywhere: tourist paid 195.000; platform 48.750; guide's escrow +146.250; wallet balance unchanged by the tour
    const booking = (await api('GET', `/bookings/${bookingId}`, tTok)).data;
    expect(booking.totalAmount).toBe(195000);
    const wallet = (await api('GET', '/wallet/me', gTok)).data;
    expect(wallet.pendingBalance - pendingBefore).toBe(booking.basePrice - booking.platformFee);
    expect(wallet.balance).toBe(startBalance - 300000);
    expect((await api('GET', '/admin/dashboard', adminTok)).data.completedBookings).toBe(completedBefore + 1);
  });
});
