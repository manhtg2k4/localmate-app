import { test, expect } from '@playwright/test';
import { ACCOUNTS, API, PASSWORD, T as tr, api, cases, casesUI, rawFetch, registerUser, tokenFor } from './helpers';

const stamp = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;
const validUser = (over: Record<string, unknown> = {}) => ({ email: `user.${stamp()}@test.com`, password: PASSWORD, fullName: 'Người Thử', role: 'TOURIST', ...over });

/** NHÓM A – Đăng ký / đăng nhập: mỗi case 5 trường hợp. */
test.describe('Nhóm A – Đăng ký & đăng nhập', () => {
  cases('A1', 'Đăng ký với email thiếu hoặc sai bị từ chối (400)', [
    ['không có trường email', { email: undefined }],
    ['email rỗng', { email: '' }],
    ['email chỉ có dấu cách', { email: '    ' }],
    ['email không có @', { email: 'khong-phai-email' }],
    ['email là đối tượng (kiểu tấn công NoSQL)', { email: { $gt: '' } }],
  ], async (over) => {
    const r = await api('POST', '/auth/register', null, validUser(over as Record<string, unknown>));
    expect(r.status).toBe(400);
  });

  cases('A2', 'Đăng ký với vai trò không hợp lệ bị từ chối (400)', [
    ['vai trò ADMIN', 'ADMIN'],
    ['vai trò lạ SUPERUSER', 'SUPERUSER'],
    ['vai trò rỗng', ''],
    ['vai trò viết thường "tourist"', 'tourist'],
    ['vai trò là null', null],
  ], async (role) => {
    const r = await api('POST', '/auth/register', null, validUser({ role }));
    expect(r.status).toBe(400);
  });

  cases('A3', 'Đăng nhập sai không lộ thông tin tài khoản, không lỗi 500', [
    ['email không tồn tại', { email: `khong.ton.tai.${stamp()}@test.com`, password: PASSWORD }],
    ['sai mật khẩu', { email: ACCOUNTS.tourist.email, password: 'sai-mat-khau-999' }],
    ['thiếu mật khẩu', { email: ACCOUNTS.tourist.email }],
    ['thiếu email', { password: PASSWORD }],
    ['email là đối tượng {$ne: null} (kiểu tấn công NoSQL)', { email: { $ne: null }, password: PASSWORD }],
  ], async (body, label) => {
    const r = await api('POST', '/auth/login', null, body);
    expect([400, 401]).toContain(r.status);
    expect(r.data).toBeUndefined(); // no token, no user data
    if (label === 'sai mật khẩu') {
      const unknown = await api('POST', '/auth/login', null, { email: `khong.ton.tai.${stamp()}@test.com`, password: PASSWORD });
      expect(r.message).toBe(unknown.message); // does not reveal which emails exist
    }
  });

  cases('A4', 'Email được chuẩn hoá: đăng ký một kiểu viết, đăng nhập bằng chữ thường', [
    ['viết hoa toàn bộ', { build: (s: string) => `HOA.${s}@TEST.COM`, dup: true }],
    ['có dấu cách hai đầu', { build: (s: string) => `  khoang.trang.${s}@test.com  `, dup: true }],
    ['chữ hoa chữ thường lẫn lộn', { build: (s: string) => `MiXeD.CaSe.${s}@Test.Com`, dup: true }],
    ['phần tên rất dài (60 ký tự)', { build: (s: string) => `${'a'.repeat(60)}${s}@test.com`, dup: true }],
    ['có dấu + (là tài khoản khác với email gốc)', { build: (s: string) => `co.dau+nhan${s}@test.com`, dup: false }],
  ], async ({ build, dup }) => {
    const raw = build(stamp());
    const clean = raw.trim().toLowerCase();
    expect((await api('POST', '/auth/register', null, validUser({ email: raw }))).status).toBe(201);
    expect((await api('POST', '/auth/login', null, { email: clean, password: PASSWORD })).status).toBe(200);
    if (dup) expect((await api('POST', '/auth/register', null, validUser({ email: clean }))).status).toBe(409);
  });

  casesUI('A5', 'Form đăng ký chặn dữ liệu sai, có thông báo tiếng Việt', [
    ['để trống tất cả', { name: '', email: '', pass: '', expect: 'fillRequired' }],
    ['chỉ nhập họ tên', { name: 'Khách Thử', email: '', pass: '', expect: 'fillRequired' }],
    ['nhập họ tên và email, thiếu mật khẩu', { name: 'Khách Thử', email: 'a@test.com', pass: '', expect: 'fillRequired' }],
    ['mật khẩu quá ngắn (3 ký tự)', { name: 'Khách Thử', email: 'b@test.com', pass: '123', expect: 'passwordMin' }],
    ['mật khẩu 7 ký tự (thiếu 1)', { name: 'Khách Thử', email: 'c@test.com', pass: 'abcdefg', expect: 'passwordMin' }],
  ], async (page, v) => {
    const messages: string[] = [];
    page.on('dialog', async (d) => { messages.push(d.message()); await d.accept(); });
    await page.goto('/register');
    await page.locator(`input[placeholder="${tr('authProfile_fullNamePlaceholder')}"]`).waitFor({ timeout: 40000 });
    if (v.name) await page.locator(`input[placeholder="${tr('authProfile_fullNamePlaceholder')}"]`).fill(v.name);
    if (v.email) await page.locator('input[placeholder="name@example.com"]').fill(v.email);
    if (v.pass) await page.locator(`input[placeholder="${tr('authProfile_passwordPlaceholder')}"]`).fill(v.pass);
    await page.getByText(tr('authProfile_createAccount'), { exact: true }).locator('visible=true').last().click();
    await expect.poll(() => messages.length, { timeout: 10000 }).toBeGreaterThan(0);
    expect(messages[0]).toContain(tr(`authProfile_${v.expect}`));
    expect(page.url()).toContain('/register');
  });
});

/** NHÓM L – Bảo mật phiên đăng nhập: mỗi case 5 trường hợp. */
test.describe('Nhóm L – Bảo mật phiên đăng nhập', () => {
  const bearer = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

  cases('L1', 'Token sai hoặc bị sửa bị từ chối (401)', [
    ['sửa 3 ký tự cuối chữ ký', async () => { const t = await tokenFor(ACCOUNTS.tourist.email); return bearer(t.slice(0, -3) + (t.endsWith('abc') ? 'xyz' : 'abc')); }],
    ['sửa một ký tự ở phần nội dung', async () => { const t = (await tokenFor(ACCOUNTS.tourist.email)).split('.'); t[1] = t[1].slice(0, 5) + (t[1][5] === 'A' ? 'B' : 'A') + t[1].slice(6); return bearer(t.join('.')); }],
    ['chuỗi không phải token', async () => bearer('khong-phai-token')],
    ['gửi token nhưng thiếu chữ "Bearer"', async () => ({ headers: { Authorization: await tokenFor(ACCOUNTS.tourist.email) } })],
    ['token giả thuật toán "none" (không chữ ký)', async () => {
      const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
      return bearer(`${b64({ alg: 'none', typ: 'JWT' })}.${b64({ userId: '64b000000000000000000000', role: 'ADMIN' })}.`);
    }],
  ], async (makeInit) => {
    const r = await rawFetch('/auth/me', await makeInit());
    expect(r.status).toBe(401);
  });

  cases('L2', 'Refresh token sai không đổi được token mới', [
    ['chuỗi rác', { refreshToken: 'rac.rac.rac' }],
    ['không gửi refresh token', {}],
    ['refresh token rỗng', { refreshToken: '' }],
    ['dùng access token thay refresh token', null],
    ['refresh token là mảng', { refreshToken: ['a', 'b'] }],
  ], async (body) => {
    const payload = body ?? { refreshToken: await tokenFor(ACCOUNTS.tourist.email) };
    const r = await api('POST', '/auth/refresh', null, payload);
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.status).toBeLessThan(500);
    expect(r.data).toBeUndefined();
  });

  cases('L3', 'Vòng đời refresh token / đăng xuất', [
    ['sau khi đăng xuất, refresh token cũ không dùng được nữa', async () => {
      const u = await registerUser('TOURIST', 'dx1');
      expect((await api('POST', '/auth/logout', u.token, { refreshToken: u.refreshToken })).status).toBe(200);
      expect((await api('POST', '/auth/refresh', null, { refreshToken: u.refreshToken })).status).not.toBe(200);
    }],
    ['đăng xuất hai lần liên tiếp không lỗi', async () => {
      const u = await registerUser('TOURIST', 'dx2');
      expect((await api('POST', '/auth/logout', u.token, { refreshToken: u.refreshToken })).status).toBe(200);
      expect((await api('POST', '/auth/logout', u.token, { refreshToken: u.refreshToken })).status).toBe(200);
    }],
    ['đăng xuất bằng refresh token rác không làm hỏng phiên hiện tại', async () => {
      const u = await registerUser('TOURIST', 'dx3');
      expect((await api('POST', '/auth/logout', u.token, { refreshToken: 'rac' })).status).toBe(200);
      expect((await api('POST', '/auth/refresh', null, { refreshToken: u.refreshToken })).status).toBe(200);
    }],
    ['refresh token chỉ dùng được MỘT lần (dùng lại lần hai bị từ chối)', async () => {
      const u = await registerUser('TOURIST', 'dx4');
      expect((await api('POST', '/auth/refresh', null, { refreshToken: u.refreshToken })).status).toBe(200);
      expect((await api('POST', '/auth/refresh', null, { refreshToken: u.refreshToken })).status).not.toBe(200);
    }],
    ['đăng xuất một thiết bị không đăng xuất thiết bị khác', async () => {
      const u = await registerUser('TOURIST', 'dx5');
      const second = await api('POST', '/auth/login', null, { email: u.email, password: PASSWORD });
      expect((await api('POST', '/auth/logout', u.token, { refreshToken: u.refreshToken })).status).toBe(200);
      expect((await api('POST', '/auth/refresh', null, { refreshToken: second.data.refreshToken })).status).toBe(200);
    }],
  ], async (scenario) => { await scenario(); });

  cases('L4', 'Tài khoản bị khoá mất quyền NGAY ở mọi chức năng, mở khoá thì dùng lại được', [
    ['xem thông tin tài khoản', ['GET', '/auth/me']],
    ['xem danh sách booking', ['GET', '/bookings']],
    ['xem yêu thích', ['GET', '/bookmarks']],
    ['xem thông báo', ['GET', '/notifications']],
    ['hỏi trợ lý AI', ['POST', '/ai/chatbot']],
  ], async ([method, route]) => {
    const u = await registerUser('TOURIST', 'khoa');
    const admin = await tokenFor(ACCOUNTS.admin.email, ACCOUNTS.admin.password);
    const call = () => api(method, route, u.token, method === 'POST' ? { message: 'xin chào' } : undefined);
    expect((await call()).status).toBeLessThan(400);
    expect((await api('PUT', `/admin/users/${u.id}/block`, admin)).status).toBe(200);
    expect([401, 403]).toContain((await call()).status);
    expect((await api('PUT', `/admin/users/${u.id}/unblock`, admin)).status).toBe(200);
    expect((await call()).status).toBeLessThan(400);
  });

  cases('L5', 'Máy chủ gửi các header bảo mật', [
    ['X-Content-Type-Options: nosniff', ['x-content-type-options', 'nosniff']],
    ['không lộ X-Powered-By', ['x-powered-by', null]],
    ['chống nhúng trang (X-Frame-Options)', ['x-frame-options', 'SAMEORIGIN']],
    ['ép dùng HTTPS (Strict-Transport-Security)', ['strict-transport-security', 'max-age']],
    ['chính sách nguồn nội dung (Content-Security-Policy)', ['content-security-policy', "default-src 'self'"]],
  ], async ([header, expected]) => {
    const res = await fetch(`${API.replace('/api/v1', '')}/health`);
    expect(res.status).toBe(200);
    const value = res.headers.get(header as string);
    if (expected === null) expect(value).toBeNull();
    else expect(value ?? '').toContain(expected as string);
  });
});
