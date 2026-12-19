import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { ACCOUNTS, MOBILE, T as tr, api, guideProfileId, isoDay, loginMobile, tokenFor, visible, withAmount } from './helpers';

/**
 * Two people use the app AT THE SAME TIME, each in their own isolated session (like a normal window and an
 * incognito window), both staying open the whole time. After signing in nobody reloads the page: each side
 * must see the other side's actions live (new request, accepted, chat messages, completed).
 * Runs headless in the background, nothing is clicked on the user's screen.
 */
test.describe.serial('Hai phiên đồng thời: Hướng dẫn viên và Du khách thao tác cùng lúc, thấy nhau theo thời gian thực', () => {
  let gCtx: BrowserContext, tCtx: BrowserContext;
  let G: Page, T: Page;
  let GID = '', tTok = '', gTok = '', bookingId = '';

  const sameMonthDay = () => (isoDay(3).slice(0, 7) === isoDay(0).slice(0, 7) ? isoDay(3) : isoDay(0));

  /** In-app navigation without reloading the page (keeps the socket connection). */
  const navigate = async (page: Page, path: string) => {
    await page.evaluate((p) => {
      window.history.pushState({}, '', p);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);
  };

  const bookingsOf = async (tok: string) => (await api('GET', '/bookings?limit=100', tok)).data as any[];

  test.beforeAll(async ({ browser }) => {
    gTok = await tokenFor(ACCOUNTS.guide.email);
    tTok = await tokenFor(ACCOUNTS.tourist.email);
    GID = await guideProfileId(gTok);
    const open = async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: MOBILE });
      const page = await ctx.newPage();
      page.on('dialog', (d) => d.accept().catch(() => {}));
      return { ctx, page };
    };
    const [g, t] = await Promise.all([open(), open()]);
    gCtx = g.ctx; G = g.page; tCtx = t.ctx; T = t.page;
  });
  test.afterAll(async () => { await Promise.all([gCtx?.close(), tCtx?.close()]); });

  test('1. Hai bên đăng nhập cùng lúc; guide mở danh sách booking, du khách mở trang guide', async () => {
    await Promise.all([
      loginMobile(G, ACCOUNTS.guide.email, ACCOUNTS.guide.password),
      loginMobile(T, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password),
    ]);
    await Promise.all([G.waitForSelector('[role=tab]', { timeout: 60000 }), T.waitForSelector('[role=tab]', { timeout: 60000 })]);
    await Promise.all([navigate(G, '/bookings'), navigate(T, `/guides/${GID}`)]);
    await expect(visible(G, tr('guideBooking_myBookings'))).toBeVisible({ timeout: 20000 });
    await expect(visible(T, tr('touristDiscovery_bookThisGuide'))).toBeVisible({ timeout: 30000 });
  });

  test('2. Du khách đặt tour → màn guide TỰ hiện yêu cầu mới (không tải lại)', async () => {
    // The new booking is the only one at 18:00-21:00: the guide's list must show it once it is created.
    await expect(G.getByText(/18:00/)).toHaveCount(0);
    await visible(T, tr('touristDiscovery_bookThisGuide')).click();
    await visible(T, tr('touristBooking_selectDate')).waitFor({ timeout: 30000 });
    await T.locator(`[data-testid$="day_${sameMonthDay()}"]`).locator('visible=true').first().click();
    // Evening slot so it never overlaps the other specs' bookings of this guide
    await T.locator('input[placeholder="09:00"]').locator('visible=true').first().fill('18:00');
    await T.locator('input[placeholder="12:00"]').locator('visible=true').first().fill('21:00');
    await visible(T, withAmount('touristBooking_proceedToPayment')).click();
    await T.waitForURL(/booking\/payment/, { timeout: 30000 });

    // The guide's open list shows the new request (18:00-21:00) without any reload.
    await expect.poll(() => G.getByText(/18:00/).count(), { timeout: 20000 }).toBeGreaterThan(0);
    const mine = (await bookingsOf(tTok)).find((b) => b.guideId?._id === GID && b.startTime === '18:00' && b.status === 'PENDING');
    expect(mine, 'the new booking exists').toBeTruthy();
    bookingId = mine._id;
  });

  test('3. Du khách thanh toán; Guide nhận yêu cầu → màn Du khách TỰ đổi sang "Đã xác nhận"', async () => {
    await visible(T, withAmount('touristBooking_payConfirm')).click();
    await expect.poll(async () => (await api('GET', `/bookings/${bookingId}`, tTok)).data.paymentStatus, { timeout: 20000 }).toBe('HELD');
    await T.waitForURL(/history/, { timeout: 20000 }); // after "Payment successful" the tourist lands on their trips

    // The tourist opens the booking: still waiting for the guide.
    await navigate(T, `/booking/${bookingId}`);
    await expect(T.getByText(tr('status_PENDING'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
    await navigate(G, `/bookings/${bookingId}`);
    await visible(G, tr('guideBooking_acceptRequest')).waitFor({ timeout: 30000 });
    await visible(G, tr('guideBooking_acceptRequest')).click();
    await expect.poll(async () => (await api('GET', `/bookings/${bookingId}`, tTok)).data.status, { timeout: 20000 }).toBe('CONFIRMED');

    // Tourist's open booking page flips from "Chờ xác nhận" to "Đã xác nhận" by itself, no reload.
    await expect(T.getByText(tr('status_CONFIRMED'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
  });

  test('4. Cả hai mở chat và nhắn CÙNG LÚC; mỗi bên thấy tin của bên kia ngay', async () => {
    await Promise.all([navigate(T, `/chat/${bookingId}`), navigate(G, `/chat/${bookingId}`)]);
    const box = `input[placeholder="${tr('touristBooking_typeMessage')}"]`;
    await Promise.all([
      T.locator(box).locator('visible=true').first().waitFor({ timeout: 30000 }),
      G.locator(box).locator('visible=true').first().waitFor({ timeout: 30000 }),
    ]);
    await Promise.all([
      expect(T.getByText(tr('touristBooking_live'))).toBeVisible({ timeout: 20000 }),
      expect(G.getByText(tr('touristBooking_live'))).toBeVisible({ timeout: 20000 }),
    ]);

    await T.locator(box).locator('visible=true').first().fill('Khách: mai mình gặp ở đâu ạ?');
    await G.locator(box).locator('visible=true').first().fill('Guide: mình đón bạn ở khách sạn nhé!');
    // press send on both sides at the same moment
    await Promise.all([
      T.getByLabel(tr('touristBooking_sendMessage')).locator('visible=true').first().click(),
      G.getByLabel(tr('touristBooking_sendMessage')).locator('visible=true').first().click(),
    ]);
    for (const page of [T, G]) {
      await expect(page.getByText('Khách: mai mình gặp ở đâu ạ?').locator('visible=true').first()).toBeVisible({ timeout: 15000 });
      await expect(page.getByText('Guide: mình đón bạn ở khách sạn nhé!').locator('visible=true').first()).toBeVisible({ timeout: 15000 });
      // each message is displayed exactly once (REST reply + socket echo are de-duplicated)
      await expect(page.getByText('Khách: mai mình gặp ở đâu ạ?')).toHaveCount(1);
    }
    const saved = (await api('GET', `/chat/${bookingId}/messages`, tTok)).data as any[];
    expect(saved.map((m) => m.text)).toEqual(expect.arrayContaining(['Khách: mai mình gặp ở đâu ạ?', 'Guide: mình đón bạn ở khách sạn nhé!']));
  });

  test('5. Guide hoàn thành tour → màn Du khách TỰ hiện "Hoàn thành"; Du khách đánh giá 5 sao ngay', async () => {
    await navigate(T, `/booking/${bookingId}`); // the tourist watches this booking while the guide finishes the tour
    await expect(T.getByText(tr('status_CONFIRMED'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });

    const pendingBefore = (await api('GET', '/wallet/me', gTok)).data.pendingBalance as number;
    await navigate(G, `/bookings/${bookingId}`);
    await visible(G, tr('guideBooking_markCompleted')).waitFor({ timeout: 30000 });
    await visible(G, tr('guideBooking_markCompleted')).click();
    await expect.poll(async () => (await api('GET', `/bookings/${bookingId}`, tTok)).data.status, { timeout: 20000 }).toBe('COMPLETED');

    // Tourist's open booking page flips to "Hoàn thành" with the review button, by itself.
    await expect(T.getByText(tr('status_COMPLETED'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
    await expect(visible(T, tr('touristBooking_writeReview'))).toBeVisible({ timeout: 20000 });

    // The guide's share (75%) is waiting in the wallet (escrow 48h)
    const booking = (await api('GET', `/bookings/${bookingId}`, tTok)).data;
    const pendingAfter = (await api('GET', '/wallet/me', gTok)).data.pendingBalance as number;
    expect(pendingAfter - pendingBefore).toBe(booking.basePrice - booking.platformFee);

    await visible(T, tr('touristBooking_writeReview')).click();
    await visible(T, tr('touristBooking_submitReview')).waitFor({ timeout: 30000 });
    await T.getByLabel(tr('touristBooking_starsLabel', { count: 5 }), { exact: true }).locator('visible=true').first().click();
    await T.locator('textarea').locator('visible=true').first().fill('Hai phiên cùng lúc: tour rất tuyệt!');
    await visible(T, tr('touristBooking_submitReview')).click();
    await expect.poll(async () => JSON.stringify((await api('GET', `/reviews/guide/${GID}`, tTok)).data), { timeout: 20000 }).toContain('Hai phiên cùng lúc');
  });
});
