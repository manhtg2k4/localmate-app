import { test, expect, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { ACCOUNTS, ADMIN, MOBILE, T as tr, api, guideProfileId, isoDay, loginAdmin, loginMobile, mobilePage, tokenFor, visible, withAmount } from './helpers';

/**
 * One booking lifecycle driven through the real UIs by several actors at the same time:
 * Tourist + Tourist2 (mobile), Guide (mobile) and Admin (web). Backend state is asserted after each UI step.
 */
test.describe.serial('Vòng đời booking – nhiều người dùng đồng thời', () => {
  let browser: Browser;
  const ctxs: BrowserContext[] = [];
  let T: Page, T2: Page, G: Page, A: Page;
  let GID: string, tTok: string, t2Tok: string, gTok: string;
  let bookingA = '', bookingB = '';

  // Seed data already has a CONFIRMED tour for this guide tomorrow (09:00-13:00), so pick another day
  // that is visible on the calendar's current month (today if +2 days rolls into the next month).
  const sameMonthDay = () => (isoDay(2).slice(0, 7) === isoDay(0).slice(0, 7) ? isoDay(2) : isoDay(0));

  const goMobile = async (p: Page, path: string, waitText?: string) => {
    await p.goto(MOBILE + path);
    if (waitText) await visible(p, waitText).waitFor({ timeout: 40000 });
  };

  async function bookViaUI(p: Page) {
    await goMobile(p, `/guides/${GID}`, tr('touristDiscovery_bookThisGuide'));
    await visible(p, tr('touristDiscovery_bookThisGuide')).click();
    await visible(p, tr('touristBooking_selectDate')).waitFor({ timeout: 30000 });
    await p.locator(`[data-testid$="day_${sameMonthDay()}"]`).locator('visible=true').first().click();
    await visible(p, withAmount('touristBooking_proceedToPayment')).click();
    await p.waitForURL(/booking\/payment/, { timeout: 30000 });
    await visible(p, withAmount('touristBooking_payConfirm')).waitFor({ timeout: 30000 });
  }

  const myPending = async (tok: string) => {
    const r = await api('GET', '/bookings?limit=50', tok);
    return (r.data as any[]).find((b) => b.guideId?._id === GID && ['PENDING', 'CONFIRMED'].includes(b.status));
  };
  const statusOf = async (id: string, tok: string) => (await api('GET', `/bookings/${id}`, tok)).data?.status;

  test.beforeAll(async ({ browser: b }) => {
    browser = b;
    gTok = await tokenFor(ACCOUNTS.guide.email);
    tTok = await tokenFor(ACCOUNTS.tourist.email);
    t2Tok = await tokenFor(ACCOUNTS.tourist2.email);
    GID = await guideProfileId(gTok);
    for (const _ of [0, 1, 2]) ctxs.push((await mobilePage(browser)).ctx);
    T = await ctxs[0].newPage(); T2 = await ctxs[1].newPage(); G = await ctxs[2].newPage();
    const adminCtx = await browser.newContext({ viewport: { width: 1360, height: 800 } });
    ctxs.push(adminCtx); A = await adminCtx.newPage();
  });
  test.afterAll(async () => { await Promise.all(ctxs.map((c) => c.close())); });

  test('4 người đăng nhập cùng lúc (2 tourist, 1 guide, 1 admin)', async () => {
    await Promise.all([
      (async () => { await loginMobile(T, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password); await expect(T.getByText('Khám phá').first()).toBeVisible({ timeout: 40000 }); })(),
      (async () => { await loginMobile(T2, ACCOUNTS.tourist2.email, ACCOUNTS.tourist2.password); await expect(T2.getByText('Khám phá').first()).toBeVisible({ timeout: 40000 }); })(),
      (async () => { await loginMobile(G, ACCOUNTS.guide.email, ACCOUNTS.guide.password); await G.waitForSelector('[role=tab]', { timeout: 40000 }); })(),
      loginAdmin(A),
    ]);
  });

  test('2 tourist cùng đặt 1 guide cùng lúc → đều tới màn thanh toán', async () => {
    await Promise.all([bookViaUI(T), bookViaUI(T2)]);
    // The booking CTAs are not hidden behind the floating tab bar.
    await expect(visible(T, withAmount('touristBooking_payConfirm'))).toBeVisible();
  });

  test('2 tourist bấm Pay cùng lúc → tiền được giữ escrow cho cả hai', async () => {
    await Promise.all([visible(T, withAmount('touristBooking_payConfirm')).click(), visible(T2, withAmount('touristBooking_payConfirm')).click()]);
    await expect.poll(async () => Boolean(await myPending(tTok)) && Boolean(await myPending(t2Tok)), { timeout: 20000 }).toBe(true);
    bookingA = (await myPending(tTok)).id ?? (await myPending(tTok))._id;
    bookingB = (await myPending(t2Tok))._id;
    expect(bookingA).not.toBe(bookingB);
    // A second checkout is refused because the payment is already HELD.
    await expect.poll(async () => (await api('POST', '/payments/checkout', tTok, { bookingId: bookingA })).status, { timeout: 20000 }).toBe(409);
    await expect.poll(async () => (await api('POST', '/payments/checkout', t2Tok, { bookingId: bookingB })).status, { timeout: 20000 }).toBe(409);
  });

  test('Guide thấy cả 2 yêu cầu; Admin thấy booking mới trên web (đồng thời)', async () => {
    await Promise.all([
      (async () => { await goMobile(G, '/bookings'); await expect(G.getByText(/John Smith|Sarah/).first()).toBeVisible({ timeout: 40000 }); })(),
      (async () => { await A.goto(`${ADMIN}/bookings`); await expect(A.getByText(/John Smith|Sarah/).first()).toBeVisible({ timeout: 20000 }); })(),
    ]);
  });

  test('Guide chấp nhận booking của Tourist trên UI → CONFIRMED', async () => {
    await goMobile(G, `/bookings/${bookingA}`, tr('guideBooking_acceptRequest'));
    await visible(G, tr('guideBooking_acceptRequest')).click();
    await expect.poll(() => statusOf(bookingA, tTok), { timeout: 20000 }).toBe('CONFIRMED');
  });

  test('Chat real-time hai chiều Tourist ↔ Guide (không reload)', async () => {
    await Promise.all([goMobile(T, `/chat/${bookingA}`), goMobile(G, `/chat/${bookingA}`)]);
    const box = `input[placeholder="${tr('touristBooking_typeMessage')}"]`;
    await Promise.all([T.waitForSelector(box, { timeout: 40000 }), G.waitForSelector(box, { timeout: 40000 })]);
    await T.locator(box).locator('visible=true').first().fill('Xin chào guide, hẹn gặp 9h nhé!');
    await T.getByLabel(tr('touristBooking_sendMessage')).locator('visible=true').first().click();
    await expect(visible(G, 'Xin chào guide, hẹn gặp 9h nhé!')).toBeVisible({ timeout: 15000 });
    await G.locator(box).locator('visible=true').first().fill('Ok bạn, mình đợi ở Hồ Gươm.');
    await G.getByLabel(tr('touristBooking_sendMessage')).locator('visible=true').first().click();
    await expect(visible(T, 'Ok bạn, mình đợi ở Hồ Gươm.')).toBeVisible({ timeout: 15000 });
  });

  test('Guide từ chối booking của Tourist2 (kèm lý do) trong khi Admin xem Dashboard', async () => {
    await Promise.all([
      (async () => {
        await goMobile(G, `/bookings/${bookingB}`, tr('guideBooking_reject'));
        await visible(G, tr('guideBooking_reject'), { exact: true }).click();
        await G.locator(`input[placeholder="${tr('guideBooking_reasonPlaceholder')}"], textarea[placeholder="${tr('guideBooking_reasonPlaceholder')}"]`).locator('visible=true').first().fill('Bận lịch đột xuất');
        await visible(G, tr('guideBooking_confirmReject')).click();
      })(),
      (async () => { await A.goto(`${ADMIN}/`); await expect(A.getByText('Network Error')).toHaveCount(0); })(),
    ]);
    await expect.poll(() => statusOf(bookingB, t2Tok), { timeout: 20000 }).toBe('REJECTED');
    const pay = await api('POST', '/payments/checkout', t2Tok, { bookingId: bookingB });
    expect(pay.status).toBe(404); // rejected booking is no longer payable
  });

  test('Guide đánh dấu hoàn thành → ví ghi nhận tiền chờ (escrow 48h)', async () => {
    const before = (await api('GET', '/wallet/me', gTok)).data.pendingBalance as number;
    await goMobile(G, `/bookings/${bookingA}`, tr('guideBooking_markCompleted'));
    await visible(G, tr('guideBooking_markCompleted')).click();
    await expect.poll(() => statusOf(bookingA, tTok), { timeout: 20000 }).toBe('COMPLETED');
    const after = (await api('GET', '/wallet/me', gTok)).data.pendingBalance as number;
    expect(after).toBeGreaterThan(before);
  });

  test('Tourist đánh giá 5 sao trên UI → review hiện trên hồ sơ guide', async () => {
    await goMobile(T, `/review/${bookingA}`, tr('touristBooking_submitReview'));
    await T.getByLabel(tr('touristBooking_starsLabel', { count: 5 }), { exact: true }).locator('visible=true').first().click();
    await T.locator('textarea').locator('visible=true').first().fill('Tour tuyệt vời, guide nhiệt tình!');
    await visible(T, tr('touristBooking_submitReview')).click();
    await expect.poll(async () => JSON.stringify((await api('GET', `/reviews/guide/${GID}`, tTok)).data), { timeout: 20000 }).toContain('Tour tuyệt vời');
  });

  test('Lịch sử chuyến đi của Tourist hiển thị booking đã hoàn thành', async () => {
    await goMobile(T, '/history');
    await expect(T.getByText(/COMPLETED|Hoàn thành|Completed/i).first()).toBeVisible({ timeout: 30000 });
  });

  test('Admin duyệt các trang Reports / Users / Locations / Guides không lỗi', async () => {
    for (const r of ['reports', 'users', 'locations', 'guides', '']) {
      await A.goto(`${ADMIN}/${r}`);
      await expect(A.locator('body')).not.toContainText('Network Error');
    }
  });
});
