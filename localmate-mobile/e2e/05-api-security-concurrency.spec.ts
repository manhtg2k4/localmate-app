import { test, expect } from '@playwright/test';
import { ACCOUNTS, api, guideProfileId, isoDay, tokenFor, PASSWORD } from './helpers';

/** Backend regression tests for ownership checks and race conditions. */
test.describe.serial('Bảo mật phân quyền & đồng thời (API)', () => {
  let gTok: string, tTok: string, t2Tok: string, t3Tok: string, GID: string, LOC: string;

  test.beforeAll(async () => {
    gTok = await tokenFor(ACCOUNTS.guide.email);
    tTok = await tokenFor(ACCOUNTS.tourist.email);
    t2Tok = await tokenFor(ACCOUNTS.tourist2.email);
    t3Tok = await tokenFor(ACCOUNTS.tourist3.email);
    GID = await guideProfileId(gTok);
    LOC = (await api('GET', '/locations', tTok)).data[0]?._id ?? (await api('GET', '/locations', tTok)).data.locations[0]._id;
  });

  const book = async (tok: string, dayOff: number) =>
    (await api('POST', '/bookings', tok, { guideId: GID, locationId: LOC, bookingDate: isoDay(dayOff), startTime: '09:00', endTime: '12:00', type: 'HOURLY' })).data;
  const pay = async (tok: string, id: string) => { await api('POST', '/payments/checkout', tok, { bookingId: id }); return api('POST', '/payments/confirm', tok, { bookingId: id }); };

  test('Người lạ KHÔNG huỷ được booking của người khác', async () => {
    const b = await book(tTok, 8);
    const r = await api('PUT', `/bookings/${b._id}/cancel`, t2Tok, { reason: 'hack' });
    expect([403, 404]).toContain(r.status);
    expect((await api('GET', `/bookings/${b._id}`, tTok)).data.status).toBe('PENDING');
    // The owner still can
    expect((await api('PUT', `/bookings/${b._id}/cancel`, tTok, { reason: 'ok' })).status).toBe(200);
  });

  test('Guide xác nhận cùng 1 booking 5 lần đồng thời → đúng 1 lần thành công', async () => {
    const b = await book(tTok, 9);
    const res = await Promise.all([1, 2, 3, 4, 5].map(() => api('PUT', `/bookings/${b._id}/confirm`, gTok)));
    expect(res.filter((r) => r.status === 200)).toHaveLength(1);
  });

  test('Hoàn thành 1 booking 3 lần đồng thời → ví chỉ cộng tiền chờ 1 lần', async () => {
    const b = await book(tTok, 10);
    await pay(tTok, b._id);
    await api('PUT', `/bookings/${b._id}/confirm`, gTok);
    const before = (await api('GET', '/wallet/me', gTok)).data.pendingBalance as number;
    const res = await Promise.all([1, 2, 3].map(() => api('PUT', `/bookings/${b._id}/complete`, gTok)));
    expect(res.filter((r) => r.status === 200)).toHaveLength(1);
    const after = (await api('GET', '/wallet/me', gTok)).data.pendingBalance as number;
    // The guide earns the price minus the 25% platform commission.
    expect(after - before).toBe(b.basePrice - b.platformFee);
  });

  test('Rút toàn bộ số dư 5 lần đồng thời → chỉ 1 yêu cầu được nhận, số dư không âm', async () => {
    const guideLogin = await tokenFor('huong@test.com');
    const bal = (await api('GET', '/wallet/me', guideLogin)).data.balance as number;
    test.skip(!bal, 'seeded guide has no balance');
    const res = await Promise.all([1, 2, 3, 4, 5].map(() => api('POST', '/wallet/withdraw', guideLogin, { amount: bal, bankName: 'VCB', accountNumber: '1', accountHolder: 'A' })));
    expect(res.filter((r) => r.status === 201)).toHaveLength(1);
    expect((await api('GET', '/wallet/me', guideLogin)).data.balance).toBe(0);
  });

  test('Admin xử lý 1 yêu cầu rút tiền 2 lần đồng thời (từ chối) → hoàn tiền đúng 1 lần', async () => {
    const admin = await tokenFor(ACCOUNTS.admin.email, ACCOUNTS.admin.password);
    const tok = await tokenFor('nam@test.com');
    const bal = (await api('GET', '/wallet/me', tok)).data.balance as number;
    test.skip(!bal, 'seeded guide has no balance');
    const w = await api('POST', '/wallet/withdraw', tok, { amount: 250000, bankName: 'VCB', accountNumber: '1', accountHolder: 'A' });
    expect(w.status).toBe(201);
    const res = await Promise.all([1, 2].map(() => api('PUT', `/admin/withdrawals/${w.data._id}`, admin, { status: 'rejected', adminNote: 'x' })));
    expect(res.filter((r) => r.status === 200)).toHaveLength(1);
    expect((await api('GET', '/wallet/me', tok)).data.balance).toBe(bal);
  });

  test('Mô hình giá: khách trả đúng giá niêm yết, nền tảng thu 25% chiết khấu, guide nhận 75%', async () => {
    const b = await book(tTok, 13); // 09:00-12:00 = 3 hours
    const guide = (await api('GET', '/guides/me/profile', gTok)).data;
    expect(b.basePrice).toBe(guide.hourlyRate * 3);
    expect(b.totalAmount).toBe(b.basePrice);
    expect(b.platformFee).toBe(Math.round(b.basePrice * 0.25));
    expect(Number.isInteger(b.totalAmount) && Number.isInteger(b.platformFee)).toBe(true);
    await api('POST', '/payments/checkout', tTok, { bookingId: b._id });
    const paid = await api('POST', '/payments/confirm', tTok, { bookingId: b._id });
    expect(paid.data.payment.guideAmount).toBe(b.basePrice - b.platformFee);
    expect(paid.data.payment.platformFee).toBe(b.platformFee);
  });

  test('Rút dưới mức tối thiểu 200.000 ₫ bị từ chối', async () => {
    const r = await api('POST', '/wallet/withdraw', gTok, { amount: 150000, bankName: 'VCB', accountNumber: '1', accountHolder: 'A' });
    expect(r.status).toBe(400);
  });

  test('Rút vượt số dư / số tiền âm bị từ chối', async () => {
    expect((await api('POST', '/wallet/withdraw', gTok, { amount: 99999999, bankName: 'x', accountNumber: '1', accountHolder: 'A' })).status).toBe(400);
    expect((await api('POST', '/wallet/withdraw', gTok, { amount: -50, bankName: 'x', accountNumber: '1', accountHolder: 'A' })).status).toBe(400);
  });

  test('Người lạ không đọc/gửi được chat của booking người khác', async () => {
    const b = await book(tTok, 11);
    expect([403, 404]).toContain((await api('GET', `/chat/${b._id}/messages`, t3Tok)).status);
    expect([403, 404]).toContain((await api('POST', `/chat/${b._id}/messages`, t3Tok, { text: 'hi' })).status);
  });

  test('Thanh toán trùng song song (3 lần) → idempotent, chỉ 1 payment HELD', async () => {
    const b = await book(t2Tok, 12);
    await api('POST', '/payments/checkout', t2Tok, { bookingId: b._id });
    const res = await Promise.all([1, 2, 3].map(() => api('POST', '/payments/confirm', t2Tok, { bookingId: b._id })));
    expect(res.every((r) => r.status === 200 && r.data.payment.status === 'HELD')).toBe(true);
  });

  test('60 request đọc song song đều thành công', async () => {
    const admin = await tokenFor(ACCOUNTS.admin.email, ACCOUNTS.admin.password);
    const paths: Array<[string, string]> = [['/locations', tTok], ['/guides', tTok], ['/admin/dashboard', admin], ['/bookings', tTok]];
    const res = await Promise.all(Array.from({ length: 60 }, (_, i) => api('GET', paths[i % 4][0], paths[i % 4][1])));
    expect(res.every((r) => r.status === 200)).toBe(true);
  });

  test('Chống trùng lịch: không đặt được khung giờ guide đã CONFIRMED; khung khác vẫn đặt được', async () => {
    const day = 20;
    const first = await book(tTok, day); // 09:00-12:00
    expect((await api('PUT', `/bookings/${first._id}/confirm`, gTok)).status).toBe(200);
    // Overlapping slot is refused at creation
    const clash = await api('POST', '/bookings', t2Tok, { guideId: GID, locationId: LOC, bookingDate: isoDay(day), startTime: '11:00', endTime: '14:00', type: 'HOURLY' });
    expect(clash.status).toBe(409);
    // A DAILY booking that day also clashes
    const daily = await api('POST', '/bookings', t2Tok, { guideId: GID, locationId: LOC, bookingDate: isoDay(day), startTime: '08:00', endTime: '17:00', type: 'DAILY' });
    expect(daily.status).toBe(409);
    // Back-to-back (12:00-15:00) and other days are fine
    const after = await api('POST', '/bookings', t2Tok, { guideId: GID, locationId: LOC, bookingDate: isoDay(day), startTime: '12:00', endTime: '15:00', type: 'HOURLY' });
    expect(after.status).toBe(201);
    const otherDay = await api('POST', '/bookings', t2Tok, { guideId: GID, locationId: LOC, bookingDate: isoDay(day + 1), startTime: '09:00', endTime: '12:00', type: 'HOURLY' });
    expect(otherDay.status).toBe(201);
  });

  test('Chống trùng lịch khi duyệt: 2 yêu cầu PENDING trùng giờ → chỉ xác nhận được 1', async () => {
    const day = 22;
    const [a, b] = await Promise.all([book(tTok, day), book(t2Tok, day)]); // both PENDING, same slot: allowed
    expect(a._id && b._id).toBeTruthy();
    expect((await api('PUT', `/bookings/${a._id}/confirm`, gTok)).status).toBe(200);
    const second = await api('PUT', `/bookings/${b._id}/confirm`, gTok);
    expect(second.status).toBe(409);
    expect((await api('GET', `/bookings/${b._id}`, t2Tok)).data.status).toBe('PENDING');
  });

  test('Đặt dưới 2 giờ bị từ chối bằng 400 (không phải 500)', async () => {
    const r = await api('POST', '/bookings', tTok, { guideId: GID, locationId: LOC, bookingDate: isoDay(30), startTime: '09:00', endTime: '10:00', type: 'HOURLY' });
    expect(r.status).toBe(400);
    void t3Tok; void PASSWORD;
  });
});
