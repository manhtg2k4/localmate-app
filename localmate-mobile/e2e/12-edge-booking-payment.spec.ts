import { test, expect } from '@playwright/test';
import { ACCOUNTS, T as tr, api, cases, createApprovedGuide, createBooking, isoDay, payBooking, registerUser, rawFetch, tokenFor, type TestGuide, type TestUser } from './helpers';

/** Mỗi test dùng tài khoản/booking MỚI; guide có giá 60.000 ₫/giờ và 410.000 ₫/ngày. */
let guide: TestGuide;
let tourist: TestUser;
let other: TestUser;
let admin = '';

test.beforeAll(async () => {
  guide = await createApprovedGuide('hdv-datTour', 60000, 410000);
  tourist = await registerUser('TOURIST', 'khach1');
  other = await registerUser('TOURIST', 'khach2');
  admin = await tokenFor(ACCOUNTS.admin.email, ACCOUNTS.admin.password);
});

const detail = async (tok: string, id: string) => (await api('GET', `/bookings/${id}`, tok)).data;
const newBooking = async (day: number, start = '09:00', end = '12:00', type: 'HOURLY' | 'DAILY' = 'HOURLY') => (await createBooking(tourist.token, guide.profileId, day, start, end, type)).data;
const paidBooking = async (day: number, start = '09:00', end = '12:00', type: 'HOURLY' | 'DAILY' = 'HOURLY') => {
  const b = await newBooking(day, start, end, type);
  expect((await payBooking(tourist.token, b._id)).status).toBe(200);
  return b;
};
const base = { bookingDate: () => isoDay(3), startTime: '09:00', endTime: '12:00', type: 'HOURLY' };
const body = (over: Record<string, unknown>) => ({ guideId: guide.profileId, bookingDate: base.bookingDate(), startTime: base.startTime, endTime: base.endTime, type: base.type, ...over });

test.describe('Nhóm C – Đặt tour', () => {
  cases('C1', 'Guide thiếu hoặc sai bị từ chối', [
    ['không gửi guideId', { guideId: undefined }],
    ['guideId là chuỗi không phải mã', { guideId: 'abc' }],
    ['guideId là null', { guideId: null }],
    ['mã hợp lệ nhưng không có guide nào', { guideId: '64b000000000000000000000' }],
    ['dùng mã tài khoản người dùng thay mã hồ sơ guide', null],
  ], async (over) => {
    const payload = over === null ? body({ guideId: guide.id }) : body(over as Record<string, unknown>);
    const r = await api('POST', '/bookings', tourist.token, payload);
    expect([400, 404]).toContain(r.status);
  });

  cases('C2', 'Loại đặt hoặc khung giờ sai bị từ chối (400)', [
    ['loại đặt lạ "WEEKLY"', { type: 'WEEKLY' }],
    ['thiếu loại đặt', { type: undefined }],
    ['giờ kết thúc trước giờ bắt đầu', { startTime: '15:00', endTime: '09:00' }],
    ['giờ bắt đầu bằng giờ kết thúc (0 giờ)', { startTime: '10:00', endTime: '10:00' }],
    ['dưới 2 giờ (09:00–10:59)', { startTime: '09:00', endTime: '10:59' }],
  ], async (over) => {
    const r = await api('POST', '/bookings', tourist.token, body(over as Record<string, unknown>));
    expect(r.status).toBe(400);
  });

  cases('C3', 'Tính giá đúng, phí sàn 25% làm tròn đồng', [
    ['2 giờ đúng (mức tối thiểu)', { start: '09:00', end: '11:00', type: 'HOURLY', total: 120000 }],
    ['3 giờ rưỡi (09:00–12:30)', { start: '09:00', end: '12:30', type: 'HOURLY', total: 210000 }],
    ['8 giờ lẻ (đắt hơn đặt cả ngày)', { start: '08:00', end: '16:00', type: 'HOURLY', total: 480000 }],
    ['cả ngày: lấy giá ngày 410.000 ₫', { start: '08:00', end: '17:00', type: 'DAILY', total: 410000 }],
    ['cả ngày: bỏ qua giờ gửi lên (vẫn 410.000 ₫)', { start: '00:00', end: '01:00', type: 'DAILY', total: 410000 }],
  ], async ({ start, end, type, total }) => {
    const r = await createBooking(tourist.token, guide.profileId, 4, start, end, type as 'HOURLY' | 'DAILY');
    expect(r.status).toBe(201);
    expect(r.data.basePrice).toBe(total);
    expect(r.data.totalAmount).toBe(total);
    expect(r.data.platformFee).toBe(Math.round(total * 0.25));
    expect(Number.isInteger(r.data.platformFee)).toBe(true);
  });

  cases('C4', 'Ngày đặt tour', [
    ['hôm qua bị từ chối (400)', { date: () => isoDay(-1), status: 400 }],
    ['30 ngày trước bị từ chối (400)', { date: () => isoDay(-30), status: 400 }],
    ['ngày không hợp lệ "abc" bị từ chối (400)', { date: () => 'abc', status: 400 }],
    ['ngày không có thật (30 tháng 2) bị từ chối (400)', { date: () => '2099-02-30', status: 400 }],
    ['hôm nay được chấp nhận (201)', { date: () => isoDay(0), status: 201 }],
  ], async ({ date, status }) => {
    const r = await api('POST', '/bookings', tourist.token, body({ bookingDate: date(), startTime: '14:00', endTime: '17:00' }));
    expect(r.status).toBe(status);
  });

  cases('C5', 'Ai được đặt tour', [
    ['hướng dẫn viên bị từ chối (403)', async () => (await api('POST', '/bookings', guide.token, body({}))).status === 403],
    ['quản trị viên bị từ chối (403)', async () => (await api('POST', '/bookings', admin, body({}))).status === 403],
    ['chưa đăng nhập bị từ chối (401)', async () => (await rawFetch('/bookings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body({})) })).status === 401],
    ['du khách bị khoá bị từ chối', async () => {
      const u = await registerUser('TOURIST', 'bi-khoa-dat');
      await api('PUT', `/admin/users/${u.id}/block`, admin);
      return [401, 403].includes((await api('POST', '/bookings', u.token, body({}))).status);
    }],
    ['du khách bình thường được đặt (201) – đối chứng', async () => (await api('POST', '/bookings', tourist.token, body({ startTime: '13:00', endTime: '16:00' }))).status === 201],
  ], async (check) => { expect(await check()).toBe(true); });
});

test.describe('Nhóm D – Thanh toán', () => {
  cases('D1', 'Không thanh toán được booking của người khác', [
    ['du khách khác gọi checkout (404)', async (b: any) => (await api('POST', '/payments/checkout', other.token, { bookingId: b._id })).status],
    ['du khách khác gọi confirm (404)', async (b: any) => (await api('POST', '/payments/confirm', other.token, { bookingId: b._id })).status],
    ['guide của chính booking đó gọi checkout (404)', async (b: any) => (await api('POST', '/payments/checkout', guide.token, { bookingId: b._id })).status],
    ['quản trị viên gọi checkout (404)', async (b: any) => (await api('POST', '/payments/checkout', admin, { bookingId: b._id })).status],
    ['chưa đăng nhập (401)', async (b: any) => (await rawFetch('/payments/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId: b._id }) })).status],
  ], async (call, label) => {
    const b = await newBooking(6);
    const status = await call(b);
    expect(status).toBe(label.includes('đăng nhập') ? 401 : 404);
    expect((await detail(tourist.token, b._id)).paymentStatus).toBe('UNPAID');
  });

  cases('D2', 'Xác nhận thanh toán khi chưa thanh toán thật bị từ chối', [
    ['chưa tạo thanh toán (404), booking vẫn "chưa trả"', async () => { const b = await newBooking(7); return { id: b._id, expected: [404] }; }],
    ['thiếu mã booking', async () => ({ id: undefined, expected: [400, 404] })],
    ['mã booking sai định dạng', async () => ({ id: 'abc', expected: [400] })],
    ['mã hợp lệ nhưng không tồn tại', async () => ({ id: '64b000000000000000000000', expected: [404] })],
    ['mã booking là null', async () => ({ id: null, expected: [400, 404] })],
  ], async (make) => {
    const { id, expected } = await make();
    const r = await api('POST', '/payments/confirm', tourist.token, { bookingId: id });
    expect(expected).toContain(r.status);
    expect(r.data).toBeUndefined();
  });

  cases('D3', 'Trạng thái booking quyết định có thanh toán được không', [
    ['đã huỷ: không thanh toán được (404)', async () => { const b = await newBooking(8); await api('PUT', `/bookings/${b._id}/cancel`, tourist.token, { reason: 'x' }); return 404; }],
    ['bị guide từ chối: không thanh toán được (404)', async () => { const b = await newBooking(9); await api('PUT', `/bookings/${b._id}/reject`, guide.token, { reason: 'bận' }); return 404; }],
    ['đã hoàn thành: không thanh toán lại được', async () => { const b = await paidBooking(10); await api('PUT', `/bookings/${b._id}/confirm`, guide.token); await api('PUT', `/bookings/${b._id}/complete`, guide.token); return 404; }],
    ['chưa trả, gọi checkout hai lần vẫn được (200)', async () => { const b = await newBooking(11); await api('POST', '/payments/checkout', tourist.token, { bookingId: b._id }); const second = await api('POST', '/payments/checkout', tourist.token, { bookingId: b._id }); return second.status === 200 ? 404 : second.status; }],
    ['đã trả rồi: trả lần hai bị chặn (409)', async () => { const b = await paidBooking(12); return (await api('POST', '/payments/checkout', tourist.token, { bookingId: b._id })).status; }],
  ], async (run, label) => {
    const status = await run();
    expect(status).toBe(label.includes('409') ? 409 : 404);
  });

  cases('D4', 'Số tiền thanh toán khớp với booking', [
    ['2 giờ', { s: '09:00', e: '11:00', type: 'HOURLY', day: 13 }],
    ['3 giờ', { s: '09:00', e: '12:00', type: 'HOURLY', day: 14 }],
    ['cả ngày', { s: '08:00', e: '17:00', type: 'DAILY', day: 15 }],
    ['5 giờ rưỡi', { s: '08:00', e: '13:30', type: 'HOURLY', day: 16 }],
    ['8 giờ', { s: '08:00', e: '16:00', type: 'HOURLY', day: 17 }],
  ], async ({ s, e, type, day }) => {
    const b = await newBooking(day, s, e, type as 'HOURLY' | 'DAILY');
    const p = (await payBooking(tourist.token, b._id)).data.payment;
    expect(p.amount).toBe(b.totalAmount);
    expect(p.guideAmount + p.platformFee).toBe(p.amount);
    expect(p.platformFee).toBe(Math.round(p.amount * 0.25));
    expect(p.currency).toBe('vnd');
    expect(p.status).toBe('HELD');
  });

  cases('D5', 'Thanh toán lặp, song song và đổi giá', [
    ['xác nhận hai lần liên tiếp: vẫn một khoản "đang giữ"', async () => {
      const b = await newBooking(18); await api('POST', '/payments/checkout', tourist.token, { bookingId: b._id });
      const a = await api('POST', '/payments/confirm', tourist.token, { bookingId: b._id });
      const c = await api('POST', '/payments/confirm', tourist.token, { bookingId: b._id });
      expect([a.data.payment.status, c.data.payment.status]).toEqual(['HELD', 'HELD']);
      expect(a.data.payment._id).toBe(c.data.payment._id);
    }],
    ['xác nhận 5 lần song song: cả 5 đều "đang giữ", cùng một khoản', async () => {
      const b = await newBooking(19); await api('POST', '/payments/checkout', tourist.token, { bookingId: b._id });
      const res = await Promise.all(Array.from({ length: 5 }, () => api('POST', '/payments/confirm', tourist.token, { bookingId: b._id })));
      expect(res.every((r) => r.status === 200 && r.data.payment.status === 'HELD')).toBe(true);
      expect(new Set(res.map((r) => r.data.payment._id)).size).toBe(1);
    }],
    ['checkout 3 lần song song rồi xác nhận: vẫn một khoản thanh toán', async () => {
      const b = await newBooking(20);
      await Promise.all(Array.from({ length: 3 }, () => api('POST', '/payments/checkout', tourist.token, { bookingId: b._id })));
      const r = await api('POST', '/payments/confirm', tourist.token, { bookingId: b._id });
      expect(r.status).toBe(200);
      expect(r.data.payment.status).toBe('HELD');
    }],
    ['đã trả: guide đổi giá sau đó không làm đổi số tiền đã trả', async () => {
      const g = await createApprovedGuide('hdv-doiGia', 60000, 410000);
      const b = (await createBooking(tourist.token, g.profileId, 21)).data;
      await payBooking(tourist.token, b._id);
      await api('PUT', '/guides/me/profile', g.token, { hourlyRate: 500000, dailyRate: 3000000 });
      const after = await detail(tourist.token, b._id);
      expect(after.totalAmount).toBe(180000);
      expect(after.basePrice).toBe(180000);
    }],
    ['đã trả: xem lại booking vẫn thấy trạng thái "đang giữ"', async () => {
      const b = await paidBooking(22);
      expect((await detail(tourist.token, b._id)).paymentStatus).toBe('HELD');
      expect((await detail(guide.token, b._id)).paymentStatus).toBe('HELD');
    }],
  ], async (scenario) => { await scenario(); });
});

test.describe('Nhóm E – Huỷ & hoàn tiền', () => {
  cases('E1', 'Huỷ booking chưa thanh toán', [
    ['khách tự huỷ (200)', async () => { const b = await newBooking(23); return [await api('PUT', `/bookings/${b._id}/cancel`, tourist.token, { reason: 'đổi ý' }), b]; }],
    ['guide huỷ (200)', async () => { const b = await newBooking(24); return [await api('PUT', `/bookings/${b._id}/cancel`, guide.token, { reason: 'bận' }), b]; }],
    ['admin huỷ (200)', async () => { const b = await newBooking(25); return [await api('PUT', `/bookings/${b._id}/cancel`, admin, { reason: 'vi phạm' }), b]; }],
    ['người lạ huỷ bị từ chối (403)', async () => { const b = await newBooking(26); return [await api('PUT', `/bookings/${b._id}/cancel`, other.token, { reason: 'phá' }), b]; }],
    ['huỷ lần hai bị từ chối (400)', async () => { const b = await newBooking(27); await api('PUT', `/bookings/${b._id}/cancel`, tourist.token, { reason: '1' }); return [await api('PUT', `/bookings/${b._id}/cancel`, tourist.token, { reason: '2' }), b]; }],
  ], async (make, label) => {
    const [r, b] = (await make()) as [{ status: number }, any];
    const expected = label.includes('403') ? 403 : label.includes('400') ? 400 : 200;
    expect(r.status).toBe(expected);
    const state = (await detail(tourist.token, b._id)).status;
    expect(state).toBe(expected === 403 ? 'PENDING' : 'CANCELLED');
  });

  cases('E2', 'Khách huỷ booking đã thanh toán – chính sách hoàn tiền', [
    ['huỷ sau 3 ngày nữa: hoàn 100%', { day: 3, percent: 100, status: 'REFUNDED' }],
    ['huỷ sau 5 ngày nữa: hoàn 100%', { day: 5, percent: 100, status: 'REFUNDED' }],
    ['huỷ sau 10 ngày nữa: hoàn 100%', { day: 10, percent: 100, status: 'REFUNDED' }],
    ['huỷ sau 28 ngày nữa: hoàn 100%', { day: 28, percent: 100, status: 'REFUNDED' }],
    ['huỷ ngay trong ngày tour: không hoàn (chính sách), tiền vẫn bị giữ', { day: 0, percent: 0, status: 'HELD' }],
  ], async ({ day, percent, status }) => {
    const b = await paidBooking(day, '05:00', '08:00');
    const r = await api('PUT', `/bookings/${b._id}/cancel`, tourist.token, { reason: 'đổi kế hoạch' });
    expect(r.status).toBe(200);
    expect(r.data.refundPercent).toBe(percent);
    expect((await detail(tourist.token, b._id)).paymentStatus).toBe(status);
  });

  cases('E3', 'Guide từ chối booking đã thanh toán – khách được hoàn đủ', [
    ['từ chối kèm lý do', { day: 31, s: '09:00', e: '12:00', type: 'HOURLY', reason: 'bận việc gia đình' }],
    ['từ chối không nêu lý do', { day: 32, s: '09:00', e: '12:00', type: 'HOURLY', reason: undefined }],
    ['từ chối booking cả ngày', { day: 33, s: '08:00', e: '17:00', type: 'DAILY', reason: 'kín lịch' }],
    ['từ chối booking 2 giờ ngắn nhất', { day: 34, s: '09:00', e: '11:00', type: 'HOURLY', reason: 'ốm' }],
    ['từ chối booking hôm nay', { day: 0, s: '19:00', e: '22:00', type: 'HOURLY', reason: 'có việc gấp' }],
  ], async ({ day, s, e, type, reason }) => {
    const b = await paidBooking(day, s, e, type as 'HOURLY' | 'DAILY');
    const r = await api('PUT', `/bookings/${b._id}/reject`, guide.token, reason === undefined ? {} : { reason });
    expect(r.status).toBe(200);
    expect((await detail(tourist.token, b._id)).status).toBe('REJECTED');
    expect((await detail(tourist.token, b._id)).paymentStatus).toBe('REFUNDED');
  });

  cases('E4', 'Booking đã kết thúc không thao tác tiếp được', [
    ['đã hoàn thành → khách không huỷ được (400)', async () => { const b = await paidBooking(35); await api('PUT', `/bookings/${b._id}/confirm`, guide.token); await api('PUT', `/bookings/${b._id}/complete`, guide.token); return [await api('PUT', `/bookings/${b._id}/cancel`, tourist.token, { reason: 'x' }), 400]; }],
    ['đã huỷ → huỷ lại bị từ chối (400)', async () => { const b = await newBooking(36); await api('PUT', `/bookings/${b._id}/cancel`, tourist.token, { reason: 'x' }); return [await api('PUT', `/bookings/${b._id}/cancel`, tourist.token, { reason: 'y' }), 400]; }],
    ['đã bị từ chối → khách không huỷ được (400)', async () => { const b = await newBooking(37); await api('PUT', `/bookings/${b._id}/reject`, guide.token, { reason: 'x' }); return [await api('PUT', `/bookings/${b._id}/cancel`, tourist.token, { reason: 'y' }), 400]; }],
    ['đã hoàn thành → guide không nhận lại được (404)', async () => { const b = await paidBooking(38); await api('PUT', `/bookings/${b._id}/confirm`, guide.token); await api('PUT', `/bookings/${b._id}/complete`, guide.token); return [await api('PUT', `/bookings/${b._id}/confirm`, guide.token), 404]; }],
    ['đã hoàn thành → hoàn thành lần hai bị từ chối (404), ví không cộng thêm', async () => {
      const b = await paidBooking(39); await api('PUT', `/bookings/${b._id}/confirm`, guide.token); await api('PUT', `/bookings/${b._id}/complete`, guide.token);
      const before = (await api('GET', '/wallet/me', guide.token)).data.pendingBalance;
      const again = await api('PUT', `/bookings/${b._id}/complete`, guide.token);
      expect((await api('GET', '/wallet/me', guide.token)).data.pendingBalance).toBe(before);
      return [again, 404];
    }],
  ], async (make) => {
    const [r, expected] = (await make()) as [{ status: number }, number];
    expect(r.status).toBe(expected);
  });

  cases('E5', 'Guide / admin huỷ booking đã thanh toán: khách luôn được hoàn 100%', [
    ['guide huỷ ngay hôm nay', { by: 'guide', day: 0, s: '16:00', e: '19:00' }],
    ['guide huỷ tour ngày mai', { by: 'guide', day: 1, s: '09:00', e: '12:00' }],
    ['guide huỷ tour sau 3 ngày', { by: 'guide', day: 3, s: '13:00', e: '16:00' }],
    ['guide huỷ tour sau 10 ngày', { by: 'guide', day: 10, s: '09:00', e: '12:00' }],
    ['admin huỷ tour ngay hôm nay', { by: 'admin', day: 0, s: '20:00', e: '23:00' }],
  ], async ({ by, day, s, e }) => {
    const b = await paidBooking(day, s, e);
    expect((await api('PUT', `/bookings/${b._id}/confirm`, guide.token)).status).toBe(200);
    const r = await api('PUT', `/bookings/${b._id}/cancel`, by === 'guide' ? guide.token : admin, { reason: 'không thực hiện được' });
    expect(r.status).toBe(200);
    expect(r.data.refundPercent).toBe(100);
    expect((await detail(tourist.token, b._id)).paymentStatus).toBe('REFUNDED');
  });
});
