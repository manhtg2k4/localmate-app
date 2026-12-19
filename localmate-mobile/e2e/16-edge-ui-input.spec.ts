import { expect, test, type Page } from '@playwright/test';
import { ACCOUNTS, MOBILE, T as tr, api, casesUI, createApprovedGuide, createBooking, guideProfileId, isoDay, loginMobile, payBooking, registerUser, tokenFor, visible, withAmount } from './helpers';

/** NHÓM M – Giao diện nhập liệu: nhập thiếu, nhập sai, vượt giới hạn. Mỗi case 5 trường hợp, chạy trên giao diện thật. */
let GID = '';
test.beforeAll(async () => {
  GID = await guideProfileId(await tokenFor(ACCOUNTS.guide.email));
});

/** Collects every native dialog (alert) the app shows. */
const watchDialogs = (page: Page) => {
  const messages: string[] = [];
  page.on('dialog', async (d) => { messages.push(d.message()); await d.accept().catch(() => {}); });
  return messages;
};
const open = async (page: Page, email: string, password: string) => {
  const messages = watchDialogs(page);
  await loginMobile(page, email, password);
  await page.waitForSelector('[role=tab]', { timeout: 40000 });
  return messages;
};
const text = (m: string[]) => m.join(' | ');

test.describe('Nhóm M – Giao diện nhập liệu', () => {
  // ------------------------------------------------------------------ M1: đặt tour
  const bookingCount = async () => ((await api('GET', '/bookings?limit=200', await tokenFor(ACCOUNTS.tourist.email))).data as any[]).length;
  casesUI('M1', 'Form đặt tour chặn dữ liệu sai', [
    ['chưa chọn ngày: nút "Chọn ngày để tiếp tục", bấm không đi tiếp', { pickDay: false, start: '09:00', end: '12:00' }],
    ['khung giờ 09:00–10:00 (1 tiếng, dưới mức 2 tiếng)', { pickDay: true, start: '09:00', end: '10:00' }],
    ['giờ kết thúc trước giờ bắt đầu (15:00 → 09:00)', { pickDay: true, start: '15:00', end: '09:00' }],
    ['để trống cả hai ô giờ', { pickDay: true, start: '', end: '' }],
    ['gõ chữ vào ô giờ ("abc")', { pickDay: true, start: 'abc', end: 'xyz' }],
  ], async (page, v) => {
    const before = await bookingCount();
    const messages = await open(page, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password);
    await page.goto(`${MOBILE}/booking/create?guideId=${GID}`);
    await visible(page, tr('touristBooking_selectDate')).waitFor({ timeout: 40000 });
    if (!v.pickDay) {
      const cta = visible(page, tr('touristBooking_selectDateToContinue'));
      await cta.waitFor({ timeout: 20000 });
      await cta.click({ force: true });
      await page.waitForTimeout(1200);
    } else {
      const day = isoDay(2).slice(0, 7) === isoDay(0).slice(0, 7) ? isoDay(2) : isoDay(0);
      await page.locator(`[data-testid$="day_${day}"]`).locator('visible=true').first().click();
      await page.locator('input[placeholder="09:00"]').locator('visible=true').first().fill(v.start);
      await page.locator('input[placeholder="12:00"]').locator('visible=true').first().fill(v.end);
      await visible(page, withAmount('touristBooking_proceedToPayment')).click();
      await expect.poll(() => text(messages), { timeout: 10000 }).toMatch(/2 giờ/);
    }
    expect(page.url()).not.toContain('/payment');
    expect(await bookingCount()).toBe(before);
  });

  // ------------------------------------------------------------------ M2: form rút tiền thiếu thông tin
  const withdrawalCount = async () => ((await api('GET', '/wallet/transactions?limit=200', await tokenFor(ACCOUNTS.guide.email))).data as any[]).length;
  const fillWithdraw = async (page: Page, f: { bank?: string; account?: string; holder?: string; amount?: string }) => {
    const bank = page.locator(`input[placeholder="${tr('guideAccount_bankNamePlaceholder')}"]`).locator('visible=true').first();
    await bank.waitFor({ timeout: 40000 });
    if (f.bank) await bank.fill(f.bank);
    if (f.account) await page.getByText(tr('guideAccount_accountNumber')).locator('visible=true').first().locator('xpath=following::input[1]').fill(f.account);
    if (f.holder) await page.locator(`input[placeholder="${tr('guideAccount_accountHolderPlaceholder')}"]`).locator('visible=true').first().fill(f.holder);
    if (f.amount !== undefined) await page.locator(`input[placeholder^="${tr('guideAccount_minPlaceholder', { amount: '' }).trim()}"]`).locator('visible=true').first().fill(f.amount);
    await visible(page, tr('guideAccount_submitRequest')).click();
  };
  const required = { bank: tr('guideAccount_bankNameRequired'), account: tr('guideAccount_accountNumberRequired'), holder: tr('guideAccount_accountHolderRequired') };
  casesUI('M2', 'Form rút tiền báo lỗi từng ô còn thiếu', [
    ['bỏ trống tất cả: hiện đủ 3 lỗi', { fill: {}, shown: ['bank', 'account', 'holder'] }],
    ['chỉ nhập ngân hàng: lỗi ở số tài khoản và chủ tài khoản', { fill: { bank: 'Vietcombank' }, shown: ['account', 'holder'] }],
    ['thiếu mỗi tên chủ tài khoản: chỉ báo ô đó', { fill: { bank: 'Vietcombank', account: '0123456789' }, shown: ['holder'] }],
    ['đủ thông tin nhưng để trống số tiền: báo mức tối thiểu 200.000 ₫', { fill: { bank: 'Vietcombank', account: '0123456789', holder: 'NGUYEN VAN MINH' }, shown: [], dialog: /200\.000/ }],
    ['đủ thông tin, số tiền vượt số dư: báo vượt số dư', { fill: { bank: 'Vietcombank', account: '0123456789', holder: 'NGUYEN VAN MINH', amount: '999999999' }, shown: [], dialog: 'exceeds' }],
  ], async (page, v) => {
    const before = await withdrawalCount();
    const messages = await open(page, ACCOUNTS.guide.email, ACCOUNTS.guide.password);
    await page.goto(`${MOBILE}/withdraw`);
    await fillWithdraw(page, v.fill as { bank?: string; account?: string; holder?: string; amount?: string });
    for (const key of ['bank', 'account', 'holder'] as const) {
      const locator = page.getByText(required[key]).locator('visible=true');
      if ((v.shown as string[]).includes(key)) await expect(locator.first(), `lỗi "${key}"`).toBeVisible({ timeout: 10000 });
      else await expect(locator, `không có lỗi "${key}"`).toHaveCount(0);
    }
    if (v.dialog === 'exceeds') await expect.poll(() => text(messages), { timeout: 10000 }).toContain(tr('guideAccount_exceedsBalance'));
    else if (v.dialog) await expect.poll(() => text(messages), { timeout: 10000 }).toMatch(v.dialog as RegExp);
    expect(await withdrawalCount()).toBe(before);
  });

  // ------------------------------------------------------------------ M3: số tiền rút
  casesUI('M3', 'Số tiền rút sai bị chặn, báo mức tối thiểu 200.000 ₫', [
    ['100.000 ₫ (dưới mức tối thiểu)', '100000'],
    ['199.999 ₫ (thiếu 1 ₫)', '199999'],
    ['số 0', '0'],
    ['số âm -5000', '-5000'],
    ['gõ chữ "abc"', 'abc'],
  ], async (page, amount) => {
    const gTok = await tokenFor(ACCOUNTS.guide.email);
    const balanceBefore = (await api('GET', '/wallet/me', gTok)).data.balance;
    const messages = await open(page, ACCOUNTS.guide.email, ACCOUNTS.guide.password);
    await page.goto(`${MOBILE}/withdraw`);
    await fillWithdraw(page, { bank: 'Vietcombank', account: '0123456789', holder: 'NGUYEN VAN MINH', amount });
    await expect.poll(() => text(messages), { timeout: 10000 }).toMatch(/200\.000/);
    expect((await api('GET', '/wallet/me', gTok)).data.balance).toBe(balanceBefore);
  });

  // ------------------------------------------------------------------ M4: đánh giá
  const completedFor = async () => {
    const g = await createApprovedGuide('hdv-ui-dg');
    const t = await registerUser('TOURIST', 'khach-ui-dg');
    const b = (await createBooking(t.token, g.profileId, 5)).data;
    await payBooking(t.token, b._id);
    await api('PUT', `/bookings/${b._id}/confirm`, g.token);
    await api('PUT', `/bookings/${b._id}/complete`, g.token);
    return { g, t, bookingId: b._id as string };
  };
  casesUI('M4', 'Form đánh giá chặn dữ liệu sai', [
    ['để trống nhận xét: báo cần viết vài dòng', { comment: '', outcome: 'required' }],
    ['nhận xét chỉ có dấu cách', { comment: '        ', outcome: 'required' }],
    ['nhận xét chỉ có xuống dòng', { comment: '\n\n\n', outcome: 'required' }],
    ['nhận xét 501 ký tự: máy chủ từ chối, đánh giá không được tạo', { comment: 'a'.repeat(501), outcome: 'tooLong' }],
    ['nhận xét đúng 500 ký tự và 3 sao: gửi thành công', { comment: 'b'.repeat(500), outcome: 'ok' }],
  ], async (page, v) => {
    const { g, t, bookingId } = await completedFor();
    const messages = await open(page, t.email, 'password123');
    await page.goto(`${MOBILE}/review/${bookingId}`);
    await visible(page, tr('touristBooking_submitReview')).waitFor({ timeout: 40000 });
    if (v.outcome === 'ok') await page.getByLabel(tr('touristBooking_starsLabel', { count: 3 }), { exact: true }).locator('visible=true').first().click();
    await page.locator('textarea').locator('visible=true').first().fill(v.comment);
    await visible(page, tr('touristBooking_submitReview')).click();
    const reviews = async () => (await api('GET', `/reviews/guide/${g.profileId}`, t.token)).data as any[];
    if (v.outcome === 'required') {
      await expect.poll(() => text(messages), { timeout: 10000 }).toContain(tr('touristBooking_errFeedbackRequired'));
      expect(await reviews()).toHaveLength(0);
    } else if (v.outcome === 'tooLong') {
      await expect.poll(() => text(messages), { timeout: 10000 }).toMatch(/chưa hợp lệ/);
      expect(await reviews()).toHaveLength(0);
    } else {
      await expect.poll(async () => (await reviews()).length, { timeout: 15000 }).toBe(1);
      expect((await reviews())[0].rating).toBe(3);
    }
  });

  // ------------------------------------------------------------------ M5: đăng nhập
  casesUI('M5', 'Form đăng nhập chặn và báo lỗi bằng tiếng Việt', [
    ['bỏ trống cả hai ô', { email: '', password: '', expect: 'fillAll' }],
    ['chỉ nhập email, thiếu mật khẩu', { email: 'tourist@test.com', password: '', expect: 'fillAll' }],
    ['đúng email, sai mật khẩu', { email: 'tourist@test.com', password: 'sai-mat-khau-999', expect: 'failed' }],
    ['email không tồn tại', { email: `khong.co.${Date.now()}@test.com`, password: 'password123', expect: 'failed' }],
    ['email chứa mã độc (thẻ HTML): chỉ báo đăng nhập thất bại, không chạy mã', { email: '<img src=x onerror=alert(1)>', password: 'password123', expect: 'failed' }],
  ], async (page, v) => {
    const messages = watchDialogs(page);
    await page.goto(`${MOBILE}/login`);
    const emailBox = page.locator('input[placeholder="name@example.com"]');
    await emailBox.waitFor({ timeout: 40000 });
    if (v.email) await emailBox.fill(v.email);
    if (v.password) await page.locator('input[placeholder="••••••••"]').fill(v.password);
    await page.getByText('Đăng nhập', { exact: true }).last().click();
    await expect.poll(() => messages.length, { timeout: 15000 }).toBeGreaterThan(0);
    expect(messages[0]).toContain(v.expect === 'fillAll' ? tr('authProfile_fillAllFields') : tr('authProfile_loginFailed'));
    await page.waitForTimeout(800);
    expect(messages.every((m) => m !== '1')).toBe(true); // an injected script would have shown alert(1)
    expect(page.url()).toContain('/login');
  });
});
