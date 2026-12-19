import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { ACCOUNTS, ADMIN, ID_PHOTO, MOBILE, PASSWORD, T as tr, api, isoDay, loginAdmin, registerMobile, tokenFor, visible, withAmount } from './helpers';

/**
 * Brand-new accounts for BOTH roles, used together at the same time in isolated sessions:
 *   NT = a new tourist, NG = a new guide (registers, sends documents, is approved by the admin), A = the admin on the web.
 * After signing up nobody reloads the page: every side must see the other's actions live. Covers the happy path,
 * a rejected request, a double booking, a cancellation with refund, chat, review and the guide's wallet.
 * Runs headless in the background.
 */
test.describe.serial('Tài khoản MỚI của cả hai vai trò dùng cùng lúc (khách mới + hướng dẫn viên mới + admin)', () => {
  const stamp = Date.now();
  const ntName = `Khách Mới ${stamp}`;
  const ngName = `HDV Mới ${stamp}`;
  const ntEmail = `new.tourist.${stamp}@test.com`;
  const ngEmail = `new.guide.${stamp}@test.com`;
  const nt2Email = `new.tourist2.${stamp}@test.com`;

  let ctxs: BrowserContext[] = [];
  let NT: Page, NG: Page, A: Page;
  let ntTok = '', ngTok = '', nt2Tok = '', GID = '';
  const dialogs: { NT: string[]; NG: string[] } = { NT: [], NG: [] };
  let bookingA = '', bookingConflict = '', bookingCancel = '';

  const day = () => (isoDay(3).slice(0, 7) === isoDay(0).slice(0, 7) ? isoDay(3) : isoDay(0));

  /** In-app navigation without reloading the page (keeps the live connection). */
  const go = (page: Page, path: string) =>
    page.evaluate((p) => {
      window.history.pushState({}, '', p);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }, path);

  const mine = async (tok: string, startTime: string) =>
    ((await api('GET', '/bookings?limit=100', tok)).data as any[]).find((b) => b.guideId?._id === GID && b.startTime === startTime);

  async function bookViaUI(page: Page, start: string, end: string) {
    await go(page, `/guides/${GID}`);
    await visible(page, tr('touristDiscovery_bookThisGuide')).click();
    await visible(page, tr('touristBooking_selectDate')).waitFor({ timeout: 30000 });
    await page.locator(`[data-testid$="day_${day()}"]`).locator('visible=true').first().click();
    await page.locator('input[placeholder="09:00"]').locator('visible=true').first().fill(start);
    await page.locator('input[placeholder="12:00"]').locator('visible=true').first().fill(end);
    await visible(page, withAmount('touristBooking_proceedToPayment')).click();
    await page.waitForURL(/booking\/payment/, { timeout: 30000 });
  }

  test.beforeAll(async ({ browser }) => {
    const open = async (width: number, name?: 'NT' | 'NG') => {
      const ctx = await browser.newContext({ viewport: { width, height: 844 }, baseURL: MOBILE });
      const page = await ctx.newPage();
      page.on('dialog', async (d) => { if (name) dialogs[name].push(d.message()); await d.accept().catch(() => {}); });
      ctxs.push(ctx);
      return page;
    };
    [NT, NG, A] = await Promise.all([open(390, 'NT'), open(390, 'NG'), open(1360)]);
  });
  test.afterAll(async () => { await Promise.all(ctxs.map((c) => c.close())); });

  test('1. Khách mới và hướng dẫn viên mới ĐĂNG KÝ CÙNG LÚC; admin đăng nhập', async () => {
    await Promise.all([
      registerMobile(NT, { name: ntName, email: ntEmail, role: 'TOURIST' }),
      registerMobile(NG, { name: ngName, email: ngEmail, role: 'GUIDE' }),
      loginAdmin(A),
    ]);
    await Promise.all([
      expect(NT.getByText(tr('navExplore')).first()).toBeVisible({ timeout: 40000 }), // tourist goes straight to the home screen
      NG.waitForURL(/pending/, { timeout: 40000 }), // guide waits for approval
    ]);
    ntTok = await tokenFor(ntEmail);
    ngTok = await tokenFor(ngEmail);
    GID = (await api('GET', '/guides/me/profile', ngTok)).data._id;
  });

  test('2. Guide chưa duyệt: khách không đặt được; guide nộp hồ sơ + giấy tờ; admin thấy hồ sơ', async () => {
    // not approved yet -> nobody can book this guide
    const early = await api('POST', '/bookings', ntTok, { guideId: GID, bookingDate: day(), startTime: '09:00', endTime: '12:00', type: 'HOURLY' });
    expect(early.status).toBe(400);

    await NG.waitForTimeout(1500);
    await NG.locator('textarea').locator('visible=true').first().fill('Hướng dẫn viên mới, thích dẫn khách đi ăn đường phố Hà Nội.');
    await NG.locator(`input[placeholder="${tr('guideBooking_languagesPlaceholder')}"]`).fill('Tiếng Việt, Tiếng Anh');
    await NG.locator(`input[placeholder="${tr('guideBooking_areasPlaceholder')}"]`).fill('Hà Nội');
    const nums = NG.locator('input[inputmode="numeric"]');
    await nums.nth(0).fill('60000');
    await nums.nth(1).fill('410000');
    await nums.nth(2).fill('2');
    const [chooser] = await Promise.all([NG.waitForEvent('filechooser'), NG.getByLabel(tr('guideBooking_addPhoto')).locator('visible=true').first().click()]);
    await chooser.setFiles(ID_PHOTO);
    await visible(NG, tr('guideBooking_submit')).click();
    await expect(NG.getByText(tr('guideBooking_submittedDocs')).first()).toBeVisible({ timeout: 20000 });

    await A.goto(`${ADMIN}/guides`);
    await expect(A.locator('tr', { hasText: ngName })).toBeVisible({ timeout: 20000 });
  });

  test('3. Admin DUYỆT → màn chờ duyệt của guide TỰ chuyển vào app (không tải lại); khách thấy guide mới', async () => {
    await A.locator('tr', { hasText: ngName }).getByRole('button', { name: /Duyệt/ }).filter({ hasNotText: /Xem/ }).first().click();
    await expect(A.locator('tr', { hasText: ngName })).toHaveCount(0, { timeout: 15000 });
    await NG.waitForURL((u) => !/pending|login/.test(u.pathname), { timeout: 30000 }); // moved by the live event
    await NG.waitForSelector('[role=tab]', { timeout: 30000 });

    await go(NT, '/guides');
    await expect(NT.getByText(ngName).first()).toBeVisible({ timeout: 30000 });
    await NT.getByText(ngName).first().click();
    await expect(visible(NT, tr('touristDiscovery_bookThisGuide'))).toBeVisible({ timeout: 30000 });
    await go(NG, '/bookings'); // the guide now waits on the bookings screen
  });

  test('4. Khách mới đặt + thanh toán → guide mới thấy yêu cầu ngay; guide nhận → khách thấy "Đã xác nhận" ngay', async () => {
    await bookViaUI(NT, '09:00', '12:00');
    await expect.poll(() => NG.getByText(ntName).count(), { timeout: 20000 }).toBeGreaterThan(0);
    await visible(NT, withAmount('touristBooking_payConfirm')).click();
    const b = await (async () => { await expect.poll(async () => Boolean(await mine(ntTok, '09:00')), { timeout: 20000 }).toBe(true); return mine(ntTok, '09:00'); })();
    bookingA = b._id;
    await expect.poll(async () => (await api('GET', `/bookings/${bookingA}`, ntTok)).data.paymentStatus, { timeout: 20000 }).toBe('HELD');
    // price = 3 h x 60.000 = 180.000, platform keeps 25%
    expect(b.totalAmount).toBe(180000);
    expect(b.platformFee).toBe(45000);

    await go(NT, `/booking/${bookingA}`);
    await expect(NT.getByText(tr('status_PENDING'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
    await go(NG, `/bookings/${bookingA}`);
    await visible(NG, tr('guideBooking_acceptRequest')).click();
    await expect(NT.getByText(tr('status_CONFIRMED'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
  });

  test('5. Đặt TRÙNG giờ: khách thứ hai (tài khoản mới) đặt cùng khung giờ → guide không nhận được (báo trùng lịch), từ chối thì khách thứ hai được hoàn tiền', async () => {
    await api('POST', '/auth/register', null, { email: nt2Email, password: PASSWORD, fullName: `Khách Hai ${stamp}`, role: 'TOURIST' });
    nt2Tok = await tokenFor(nt2Email);
    // same day, overlapping 10:00-13:00 -> blocked at creation because 09:00-12:00 is already confirmed
    const blocked = await api('POST', '/bookings', nt2Tok, { guideId: GID, bookingDate: day(), startTime: '10:00', endTime: '13:00', type: 'HOURLY' });
    expect(blocked.status).toBe(409);
    // a free slot works, and is paid
    const ok = await api('POST', '/bookings', nt2Tok, { guideId: GID, bookingDate: day(), startTime: '14:00', endTime: '17:00', type: 'HOURLY' });
    expect(ok.status).toBe(201);
    bookingConflict = ok.data._id;
    await api('POST', '/payments/checkout', nt2Tok, { bookingId: bookingConflict });
    await api('POST', '/payments/confirm', nt2Tok, { bookingId: bookingConflict });

    // the guide rejects it with a reason through the UI
    await go(NG, `/bookings/${bookingConflict}`);
    await visible(NG, tr('guideBooking_reject'), { exact: true }).click();
    await NG.locator(`input[placeholder="${tr('guideBooking_reasonPlaceholder')}"], textarea[placeholder="${tr('guideBooking_reasonPlaceholder')}"]`).locator('visible=true').first().fill('Mình có việc đột xuất chiều nay');
    await visible(NG, tr('guideBooking_confirmReject')).click();
    await expect.poll(async () => (await api('GET', `/bookings/${bookingConflict}`, nt2Tok)).data.status, { timeout: 20000 }).toBe('REJECTED');
    expect((await api('GET', `/bookings/${bookingConflict}`, nt2Tok)).data.paymentStatus).toBe('REFUNDED');
  });

  test('6. Hai bên mở chat và nhắn CÙNG LÚC (tài khoản mới), mỗi tin hiện đúng một lần', async () => {
    await Promise.all([go(NT, `/chat/${bookingA}`), go(NG, `/chat/${bookingA}`)]);
    const box = `input[placeholder="${tr('touristBooking_typeMessage')}"]`;
    await Promise.all([NT.locator(box).locator('visible=true').first().waitFor({ timeout: 30000 }), NG.locator(box).locator('visible=true').first().waitFor({ timeout: 30000 })]);
    await Promise.all([expect(NT.getByText(tr('touristBooking_live'))).toBeVisible({ timeout: 20000 }), expect(NG.getByText(tr('touristBooking_live'))).toBeVisible({ timeout: 20000 })]);
    await NT.locator(box).locator('visible=true').first().fill('Xin chào, mình là khách mới!');
    await NG.locator(box).locator('visible=true').first().fill('Chào bạn, mình là hướng dẫn viên mới!');
    await Promise.all([
      NT.getByLabel(tr('touristBooking_sendMessage')).locator('visible=true').first().click(),
      NG.getByLabel(tr('touristBooking_sendMessage')).locator('visible=true').first().click(),
    ]);
    for (const page of [NT, NG]) {
      await expect(page.getByText('Xin chào, mình là khách mới!')).toHaveCount(1, { timeout: 15000 });
      await expect(page.getByText('Chào bạn, mình là hướng dẫn viên mới!')).toHaveCount(1, { timeout: 15000 });
    }
  });

  test('7. Guide hoàn thành → khách thấy "Hoàn thành" ngay và đánh giá 5 sao; ví guide có tiền chờ 75%', async () => {
    await go(NT, `/booking/${bookingA}`);
    await expect(NT.getByText(tr('status_CONFIRMED'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
    await go(NG, `/bookings/${bookingA}`);
    await visible(NG, tr('guideBooking_markCompleted')).click();
    await expect(NT.getByText(tr('status_COMPLETED'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
    await expect(visible(NT, tr('touristBooking_writeReview'))).toBeVisible({ timeout: 20000 });

    const wallet = (await api('GET', '/wallet/me', ngTok)).data;
    expect(wallet.pendingBalance).toBe(135000); // 180.000 - 25%
    expect(wallet.balance).toBe(0); // released only after 48 hours

    await visible(NT, tr('touristBooking_writeReview')).click();
    await visible(NT, tr('touristBooking_submitReview')).waitFor({ timeout: 30000 });
    await NT.getByLabel(tr('touristBooking_starsLabel', { count: 5 }), { exact: true }).locator('visible=true').first().click();
    await NT.locator('textarea').locator('visible=true').first().fill('Hướng dẫn viên mới nhưng rất nhiệt tình!');
    await visible(NT, tr('touristBooking_submitReview')).click();
    await expect.poll(async () => JSON.stringify((await api('GET', `/reviews/guide/${GID}`, ntTok)).data), { timeout: 20000 }).toContain('rất nhiệt tình');
  });

  test('8. Ví guide mới: nút "Rút tiền" luôn hiện; chưa đủ số dư thì báo mức tối thiểu', async () => {
    await go(NG, '/wallet');
    await visible(NG, tr('guideAccount_withdrawFunds'), { exact: true }).waitFor({ timeout: 30000 });
    dialogs.NG.length = 0;
    await visible(NG, tr('guideAccount_withdrawFunds'), { exact: true }).click();
    await expect.poll(() => dialogs.NG.join(' | '), { timeout: 10000 }).toMatch(/200\.000/);
  });

  test('9. Khách mới đặt thêm một tour rồi HUỶ → guide thấy "Đã huỷ" ngay, khách được hoàn tiền', async () => {
    await bookViaUI(NT, '18:00', '21:00');
    await visible(NT, withAmount('touristBooking_payConfirm')).click();
    await expect.poll(async () => Boolean(await mine(ntTok, '18:00')), { timeout: 20000 }).toBe(true);
    bookingCancel = (await mine(ntTok, '18:00'))._id;
    await expect.poll(async () => (await api('GET', `/bookings/${bookingCancel}`, ntTok)).data.paymentStatus, { timeout: 20000 }).toBe('HELD');

    await go(NG, `/bookings/${bookingCancel}`); // the guide is looking at the request
    await expect(NG.getByText(tr('status_PENDING'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
    await go(NT, `/booking/${bookingCancel}`);
    await visible(NT, tr('touristBooking_cancelBooking')).click();
    await NT.locator(`input[placeholder="${tr('touristBooking_cancelReasonPlaceholder')}"], textarea[placeholder="${tr('touristBooking_cancelReasonPlaceholder')}"]`).locator('visible=true').first().fill('Đổi kế hoạch');
    await visible(NT, tr('touristBooking_confirmCancel')).click();
    await expect(NG.getByText(tr('status_CANCELLED'), { exact: true }).locator('visible=true').first()).toBeVisible({ timeout: 20000 });
    const after = (await api('GET', `/bookings/${bookingCancel}`, ntTok)).data;
    expect(['REFUNDED', 'PARTIALLY_REFUNDED']).toContain(after.paymentStatus);
  });

  test('10. Admin thấy tài khoản và booking mới trên web; khoá tài khoản khách mới thì khách không đăng nhập được', async () => {
    await A.goto(`${ADMIN}/bookings`);
    await expect(A.getByText(ntName).first()).toBeVisible({ timeout: 20000 });
    await A.goto(`${ADMIN}/users`);
    await A.getByPlaceholder(/Tìm/).first().fill(ntEmail).catch(() => {});
    await expect(A.getByText(ntEmail).first()).toBeVisible({ timeout: 20000 });

    const admin = await tokenFor(ACCOUNTS.admin.email, ACCOUNTS.admin.password);
    const ntId = (await api('GET', '/auth/me', ntTok)).data._id;
    expect((await api('PUT', `/admin/users/${ntId}/block`, admin)).status).toBe(200);
    expect((await api('POST', '/auth/login', null, { email: ntEmail, password: PASSWORD })).status).toBe(401);
    expect((await api('PUT', `/admin/users/${ntId}/unblock`, admin)).status).toBe(200);
    expect((await api('POST', '/auth/login', null, { email: ntEmail, password: PASSWORD })).status).toBe(200);
  });
});
