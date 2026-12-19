import { test, expect } from '@playwright/test';
import { ACCOUNTS, api, cases, createApprovedGuide, createBooking, registerUser, tokenFor, type TestGuide, type TestUser } from './helpers';

let guide: TestGuide;
let tourist: TestUser;
let chatBooking = '';
let listBooking = '';
let admin = '';

test.beforeAll(async () => {
  guide = await createApprovedGuide('hdv-chatVi', 60000, 410000);
  tourist = await registerUser('TOURIST', 'khach-chat');
  chatBooking = (await createBooking(tourist.token, guide.profileId, 3)).data._id;
  listBooking = (await createBooking(tourist.token, guide.profileId, 4)).data._id;
  for (let i = 1; i <= 25; i++) await api('POST', `/chat/${listBooking}/messages`, i % 2 ? tourist.token : guide.token, { text: `tin số ${i}` });
  admin = await tokenFor(ACCOUNTS.admin.email, ACCOUNTS.admin.password);
});

const send = (tok: string, text: unknown, booking = chatBooking) => api('POST', `/chat/${booking}/messages`, tok, { text });
const read = async (tok: string, booking = chatBooking, query = '') => (await api('GET', `/chat/${booking}/messages${query}`, tok)).data as any[];

test.describe('Nhóm F – Chat', () => {
  cases<unknown>('F1', 'Tin nhắn rỗng hoặc sai kiểu bị từ chối (400)', [
    ['chuỗi rỗng', ''],
    ['không có trường text', undefined],
    ['text là null', null],
    ['text là số', 12345],
    ['text là mảng', ['xin chào']],
  ], async (text) => {
    const before = (await read(tourist.token)).length;
    const r = text === undefined ? await api('POST', `/chat/${chatBooking}/messages`, tourist.token, {}) : await send(tourist.token, text);
    expect(r.status).toBe(400);
    expect((await read(tourist.token)).length).toBe(before); // nothing was saved
  });

  cases('F2', 'Tin nhắn chỉ có khoảng trắng bị từ chối (400)', [
    ['toàn dấu cách', '          '],
    ['xuống dòng và tab', '\n\n\t\t'],
    ['dấu cách không ngắt dòng (nbsp)', '   '],
    ['xuống dòng kiểu Windows', ' \r\n \r\n '],
    ['một dấu cách duy nhất', ' '],
  ], async (text) => {
    expect((await send(tourist.token, text)).status).toBe(400);
  });

  cases('F3', 'Giới hạn độ dài tin nhắn (tối đa 2000 ký tự)', [
    ['1 ký tự gửi được', { len: 1, ok: true }],
    ['1000 ký tự gửi được', { len: 1000, ok: true }],
    ['đúng 2000 ký tự gửi được', { len: 2000, ok: true }],
    ['2001 ký tự bị từ chối', { len: 2001, ok: false }],
    ['10.000 ký tự bị từ chối', { len: 10000, ok: false }],
  ], async ({ len, ok }) => {
    const r = await send(tourist.token, 'a'.repeat(len));
    expect(r.status).toBe(ok ? 201 : 400);
  });

  cases('F4', 'Nội dung đặc biệt được lưu và đọc lại nguyên vẹn', [
    ['tiếng Việt có dấu đầy đủ', 'Ăn phở ở phố Hàng Giầy, uống cà phê trứng ở Giảng nhé!'],
    ['emoji', 'Hẹn gặp 👋😊🛵🍜 nhé'],
    ['có thẻ HTML', 'Mình mặc áo <b>đỏ</b> & <script>alert(1)</script>'],
    ['dấu nháy và gạch chéo ngược', `Quán "Bà Ba" ở số 5\\7, ngõ 'Chợ'`],
    ['một từ rất dài không có dấu cách (500 ký tự)', 'x'.repeat(500)],
  ], async (text) => {
    expect((await send(guide.token, text)).status).toBe(201);
    expect((await read(tourist.token)).some((m) => m.text === text)).toBe(true);
  });

  cases('F5', 'Thứ tự và chia trang của danh sách tin nhắn (25 tin)', [
    ['trang 1, 20 tin đầu theo thứ tự', { q: '?page=1&limit=20', first: 'tin số 1', last: 'tin số 20', n: 20 }],
    ['trang 2, 5 tin còn lại', { q: '?page=2&limit=20', first: 'tin số 21', last: 'tin số 25', n: 5 }],
    ['mỗi trang 5 tin, trang 3 là tin 11–15', { q: '?page=3&limit=5', first: 'tin số 11', last: 'tin số 15', n: 5 }],
    ['trang vượt quá số trang cho danh sách rỗng', { q: '?page=99&limit=20', first: null, last: null, n: 0 }],
    ['lấy 100 tin một lần: đủ 25 tin, đúng thứ tự thời gian', { q: '?page=1&limit=100', first: 'tin số 1', last: 'tin số 25', n: 25 }],
  ], async ({ q, first, last, n }) => {
    const list = await read(guide.token, listBooking, q);
    expect(list).toHaveLength(n);
    if (n > 0) {
      expect(list[0].text).toBe(first);
      expect(list[n - 1].text).toBe(last);
      const times = list.map((m) => new Date(m.createdAt).getTime());
      expect([...times].sort((a, b) => a - b)).toEqual(times);
    }
  });
});

/** Ví: guide "anh" (550.000 ₫) cho G1–G3 và guide "tuan" (1.100.000 ₫) cho G4–G5. Khoản rút thử được hoàn lại để không ảnh hưởng case khác. */
test.describe('Nhóm G – Ví & rút tiền', () => {
  let anh = '';
  let tuan = '';
  test.beforeAll(async () => {
    anh = await tokenFor('anh@test.com');
    tuan = await tokenFor('tuan@test.com');
  });
  const bank = { bankName: 'Vietcombank', accountNumber: '0123456789', accountHolder: 'NGUYEN VAN A' };
  const withdraw = (tok: string, over: Record<string, unknown>) => api('POST', '/wallet/withdraw', tok, { ...bank, amount: 200000, ...over });
  const balance = async (tok: string) => (await api('GET', '/wallet/me', tok)).data.balance as number;
  const refund = (id: string) => api('PUT', `/admin/withdrawals/${id}`, admin, { status: 'rejected', adminNote: 'hoàn lại sau khi kiểm tra' });

  cases('G1', 'Thiếu hoặc sai thông tin ngân hàng bị từ chối (400), không trừ tiền', [
    ['thiếu tên ngân hàng', { bankName: undefined }],
    ['thiếu số tài khoản', { accountNumber: undefined }],
    ['thiếu tên chủ tài khoản', { accountHolder: undefined }],
    ['tên ngân hàng toàn dấu cách', { bankName: '     ' }],
    ['tên chủ tài khoản rỗng', { accountHolder: '' }],
  ], async (over) => {
    const before = await balance(anh);
    expect((await withdraw(anh, over as Record<string, unknown>)).status).toBe(400);
    expect(await balance(anh)).toBe(before);
  });

  cases<unknown>('G2', 'Số tiền rút không hợp lệ bị từ chối (400), không trừ tiền', [
    ['chữ "abc"', 'abc'],
    ['chuỗi rỗng', ''],
    ['null', null],
    ['số 0', 0],
    ['mảng [200000]', [200000]],
  ], async (amount) => {
    const before = await balance(anh);
    expect((await withdraw(anh, { amount })).status).toBe(400);
    expect(await balance(anh)).toBe(before);
  });

  cases('G3', 'Giới hạn số tiền rút (tối thiểu 200.000 ₫, số nguyên, không quá số dư)', [
    ['199.999 ₫ (thiếu 1 ₫) bị từ chối', { amount: 199999, ok: false }],
    ['đúng 200.000 ₫ được chấp nhận', { amount: 200000, ok: true }],
    ['250.000 ₫ được chấp nhận', { amount: 250000, ok: true }],
    ['200.000,5 ₫ (số lẻ) bị từ chối', { amount: 200000.5, ok: false }],
    ['vượt số dư 1 ₫ bị từ chối', { amount: -1, ok: false }],
  ], async ({ amount, ok }) => {
    const before = await balance(anh);
    const value = amount === -1 ? before + 1 : amount;
    const r = await withdraw(anh, { amount: value });
    expect(r.status).toBe(ok ? 201 : 400);
    if (ok) {
      expect(await balance(anh)).toBe(before - value);
      expect((await refund(r.data._id)).status).toBe(200);
    }
    expect(await balance(anh)).toBe(before);
  });

  cases('G4', 'Admin xử lý một yêu cầu rút tiền – chỉ được xử lý một lần', [
    ['đã duyệt chi, sau đó từ chối → 400, ví không đổi', { first: 'completed', second: 'rejected' }],
    ['đã duyệt chi, duyệt chi lần nữa → 400', { first: 'completed', second: 'completed' }],
    ['đã từ chối, sau đó duyệt chi → 400, tiền không bị chi', { first: 'rejected', second: 'completed' }],
    ['đã từ chối, từ chối lần nữa → 400, không hoàn tiền hai lần', { first: 'rejected', second: 'rejected' }],
    ['chuyển "đang xử lý" rồi "hoàn thành" → cả hai bước đều được (200)', { first: 'processing', second: 'completed' }],
  ], async ({ first, second }) => {
    const start = await balance(tuan);
    const req = (await withdraw(tuan, {})).data;
    expect((await api('PUT', `/admin/withdrawals/${req._id}`, admin, { status: first, adminNote: 'lần 1' })).status).toBe(200);
    const mid = await balance(tuan);
    const again = await api('PUT', `/admin/withdrawals/${req._id}`, admin, { status: second, adminNote: 'lần 2' });
    if (first === 'processing') {
      expect(again.status).toBe(200);
      expect(await balance(tuan)).toBe(start - 200000);
    } else {
      expect(again.status).toBe(400);
      expect(await balance(tuan)).toBe(mid); // nothing moved on the second attempt
      expect(mid).toBe(first === 'rejected' ? start : start - 200000);
    }
  });

  cases<unknown>('G5', 'Trạng thái xử lý rút tiền không hợp lệ bị từ chối (400), yêu cầu vẫn chờ duyệt', [
    ['trạng thái lạ "foo"', 'foo'],
    ['trạng thái rỗng', ''],
    ['trạng thái null', null],
    ['viết hoa "COMPLETED" (sai định dạng)', 'COMPLETED'],
    ['đặt ngược về "pending"', 'pending'],
  ], async (status) => {
    const req = (await withdraw(anh, {})).data;
    expect((await api('PUT', `/admin/withdrawals/${req._id}`, admin, { status })).status).toBe(400);
    const row = ((await api('GET', '/wallet/transactions', anh)).data as any[]).find((w) => w._id === req._id);
    expect(row.status).toBe('pending');
    await refund(req._id);
  });
});
