import fs from 'fs';
import { test, expect } from '@playwright/test';
import { ACCOUNTS, API, ID_PHOTO, api, cases, createApprovedGuide, rawFetch, registerUser, submitGuideApplication, tokenFor } from './helpers';

let admin = '';
let tourist = '';
test.beforeAll(async () => {
  admin = await tokenFor(ACCOUNTS.admin.email, ACCOUNTS.admin.password);
  tourist = await tokenFor(ACCOUNTS.tourist.email);
});

const photo = () => fs.readFileSync(ID_PHOTO);
const pending = async () => (await api('GET', '/admin/guides/pending?limit=500', admin)).data as any[];
const profileOf = async (tok: string) => (await api('GET', '/guides/me/profile', tok)).data;
const inQueue = async (profileId: string) => (await pending()).some((p) => p._id === profileId);
const reject = (profileId: string, reason: unknown) => api('PUT', `/admin/guides/${profileId}/approve`, admin, { approve: false, reason });
/** Sends a multipart request to the guide application endpoint with the given file parts. */
const upload = async (tok: string, parts: Array<{ field: string; name: string; type: string; data: Buffer | string }>, extra: Record<string, string> = {}) => {
  const fd = new FormData();
  fd.append('bio', 'Hồ sơ thử');
  Object.entries(extra).forEach(([k, v]) => fd.append(k, v));
  for (const p of parts) fd.append(p.field, new Blob([p.data as BlobPart], { type: p.type }), p.name);
  const res = await fetch(`${API}/guides/me/register`, { method: 'POST', headers: { Authorization: `Bearer ${tok}` }, body: fd });
  return res.status;
};
const goodPart = { field: 'documents', name: 'cccd.jpg', type: 'image/jpeg', data: photo() as Buffer | string };

// ---------------------------------------------------------------- Nhóm B – Hồ sơ hướng dẫn viên
test.describe('Nhóm B – Hồ sơ hướng dẫn viên & duyệt', () => {
  cases('B1', 'Nộp hồ sơ thiếu hoặc sai giấy tờ bị từ chối (400)', [
    ['không kèm tệp nào', async (tok: string) => upload(tok, [])],
    ['gửi dạng JSON, không có tệp', async (tok: string) => (await api('POST', '/guides/me/register', tok, { bio: 'x' })).status],
    ['tệp gửi sai tên trường ("document")', async (tok: string) => upload(tok, [{ ...goodPart, field: 'document' }])],
    ['tệp gửi sai tên trường ("photo")', async (tok: string) => upload(tok, [{ ...goodPart, field: 'photo' }])],
    ['6 tệp (vượt giới hạn 5 tệp)', async (tok: string) => upload(tok, Array.from({ length: 6 }, (_, i) => ({ ...goodPart, name: `cccd${i}.jpg` })))],
  ], async (send) => {
    const g = await registerUser('GUIDE', 'thieu-giay');
    expect(await send(g.token)).toBe(400);
    expect(await inQueue((await profileOf(g.token))._id)).toBe(false);
  });

  cases('B2', 'Tệp không phải ảnh bị từ chối (400)', [
    ['tệp .txt', { name: 'ghi-chu.txt', type: 'text/plain' }],
    ['tệp .pdf', { name: 'ho-so.pdf', type: 'application/pdf' }],
    ['tệp chạy được .exe', { name: 'virus.exe', type: 'application/octet-stream' }],
    ['tệp mã .php đội lốt ảnh', { name: 'anh.php', type: 'image/jpeg' }],
    ['tệp không có đuôi', { name: 'anh', type: 'image/jpeg' }],
  ], async ({ name, type }) => {
    const g = await registerUser('GUIDE', 'tep-la');
    expect(await upload(g.token, [{ field: 'documents', name, type, data: 'noi dung gia' }])).toBe(400);
  });

  cases('B3', 'Admin từ chối hồ sơ', [
    ['kèm lý do thường (200)', { reason: 'Ảnh giấy tờ bị mờ', ok: true }],
    ['lý do có dấu tiếng Việt và ký tự đặc biệt (200)', { reason: 'Thiếu mặt sau CCCD – vui lòng chụp lại "rõ nét" & đủ 4 góc', ok: true }],
    ['lý do dài 500 ký tự (200)', { reason: 'a'.repeat(500), ok: true }],
    ['lý do rỗng bị từ chối (400), hồ sơ vẫn ở hàng chờ', { reason: '', ok: false }],
    ['lý do chỉ có dấu cách bị từ chối (400), hồ sơ vẫn ở hàng chờ', { reason: '     ', ok: false }],
  ], async ({ reason, ok }) => {
    const g = await registerUser('GUIDE', 'tu-choi');
    await submitGuideApplication(g.token);
    const id = (await profileOf(g.token))._id;
    const r = await reject(id, reason);
    expect(r.status).toBe(ok ? 200 : 400);
    const p = await profileOf(g.token);
    expect(p.isApproved).toBe(false);
    if (ok) {
      expect(p.rejectionReason).toBe(reason);
      expect(await inQueue(id)).toBe(false);
    } else {
      expect(await inQueue(id)).toBe(true);
    }
  });

  cases('B4', 'Nộp / nộp lại hồ sơ', [
    ['bị từ chối rồi nộp lại: về hàng chờ, lý do cũ bị xoá', async () => {
      const g = await registerUser('GUIDE', 'nop-lai1'); await submitGuideApplication(g.token);
      const id = (await profileOf(g.token))._id; await reject(id, 'Thiếu thông tin');
      expect((await submitGuideApplication(g.token)).status).toBe(200);
      expect(await inQueue(id)).toBe(true);
      expect((await profileOf(g.token)).rejectionReason || '').toBe('');
    }],
    ['nộp lại khi đang chờ: vẫn chỉ MỘT mục trong hàng chờ', async () => {
      const g = await registerUser('GUIDE', 'nop-lai2'); await submitGuideApplication(g.token); await submitGuideApplication(g.token);
      const id = (await profileOf(g.token))._id;
      expect((await pending()).filter((p) => p._id === id)).toHaveLength(1);
    }],
    ['guide đã được duyệt nộp thêm giấy tờ: vẫn được duyệt', async () => {
      const g = await createApprovedGuide('da-duyet');
      expect((await submitGuideApplication(g.token)).status).toBe(200);
      expect((await profileOf(g.token)).isApproved).toBe(true);
    }],
    ['giá theo giờ là số âm bị từ chối (400)', async () => {
      const g = await registerUser('GUIDE', 'gia-am');
      expect(await upload(g.token, [goodPart], { hourlyRate: '-5000' })).toBe(400);
    }],
    ['giá theo giờ không phải số bị từ chối (400)', async () => {
      const g = await registerUser('GUIDE', 'gia-chu');
      expect(await upload(g.token, [goodPart], { hourlyRate: 'rat-dat' })).toBe(400);
    }],
  ], async (scenario) => { await scenario(); });

  cases('B5', 'Duyệt hồ sơ: quyền và dữ liệu sai', [
    ['du khách duyệt bị từ chối (403)', async (id: string, ownerToken: string) => (await api('PUT', `/admin/guides/${id}/approve`, tourist, { approve: true })).status === 403],
    ['hướng dẫn viên duyệt bị từ chối (403)', async (id: string, ownerToken: string) => (await api('PUT', `/admin/guides/${id}/approve`, ownerToken, { approve: true })).status === 403],
    ['chưa đăng nhập bị từ chối (401)', async (id: string) => (await api('PUT', `/admin/guides/${id}/approve`, null, { approve: true })).status === 401],
    ['approve không phải true/false ("yes") bị từ chối (400)', async (id: string) => (await api('PUT', `/admin/guides/${id}/approve`, admin, { approve: 'yes' })).status === 400],
    ['mã hồ sơ không tồn tại (404) hoặc sai định dạng (400)', async () => {
      const missing = (await api('PUT', '/admin/guides/64b000000000000000000000/approve', admin, { approve: true })).status;
      const malformed = (await api('PUT', '/admin/guides/abc/approve', admin, { approve: true })).status;
      return missing === 404 && malformed === 400;
    }],
  ], async (check) => {
    const g = await registerUser('GUIDE', 'cho-duyet');
    await submitGuideApplication(g.token);
    const id = (await profileOf(g.token))._id;
    expect(await check(id, g.token)).toBe(true);
    expect((await profileOf(g.token)).isApproved).toBe(false); // nothing above approved it
  });
});

// ---------------------------------------------------------------- Nhóm K – Quản trị
test.describe('Nhóm K – Quản trị', () => {
  const loc = (over: Record<string, unknown>) => ({ name: `Điểm thử ${Date.now()}`, city: 'Hà Nội', description: 'thử', category: 'CULTURE', address: 'x', ...over });

  cases('K1', 'Địa điểm sai dữ liệu bị từ chối (400)', [
    ['tạo thiếu tên', () => api('POST', '/admin/locations', admin, loc({ name: undefined }))],
    ['tạo tên chỉ có dấu cách', () => api('POST', '/admin/locations', admin, loc({ name: '     ' }))],
    ['tạo sai loại địa điểm', () => api('POST', '/admin/locations', admin, loc({ category: 'KHONG_CO' }))],
    ['tạo thiếu thành phố', () => api('POST', '/admin/locations', admin, loc({ city: undefined }))],
    ['sửa sang loại không hợp lệ', async () => {
      const created = (await api('POST', '/admin/locations', admin, loc({}))).data;
      return api('PUT', `/admin/locations/${created._id}`, admin, { category: 'KHONG_CO' });
    }],
  ], async (run) => { expect((await run()).status).toBe(400); });

  cases('K2', 'Lọc và tìm người dùng', [
    ['tìm theo email đầy đủ trả đúng một người', async () => {
      const u = await registerUser('TOURIST', 'tim-email');
      const rows = (await api('GET', `/admin/users?search=${encodeURIComponent(u.email)}`, admin)).data as any[];
      expect(rows.map((r) => r.email)).toEqual([u.email]);
    }],
    ['tìm theo một phần tên có dấu', async () => {
      const u = await registerUser('TOURIST', 'Nguyễn-Thử');
      const rows = (await api('GET', `/admin/users?search=${encodeURIComponent('Nguyễn-Thử')}`, admin)).data as any[];
      expect(rows.some((r) => r.email === u.email)).toBe(true);
    }],
    ['lọc theo vai trò GUIDE chỉ trả hướng dẫn viên', async () => {
      const rows = (await api('GET', '/admin/users?role=GUIDE&limit=200', admin)).data as any[];
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.every((r) => r.role === 'GUIDE')).toBe(true);
    }],
    ['lọc vai trò TOURIST kết hợp tìm kiếm', async () => {
      const u = await registerUser('TOURIST', 'ket-hop');
      const rows = (await api('GET', `/admin/users?role=TOURIST&search=${encodeURIComponent(u.email)}`, admin)).data as any[];
      expect(rows).toHaveLength(1);
      expect((await api('GET', `/admin/users?role=GUIDE&search=${encodeURIComponent(u.email)}`, admin)).data).toHaveLength(0);
    }],
    ['ký tự đặc biệt "(*[" không gây lỗi, không có kết quả', async () => {
      const r = await api('GET', `/admin/users?search=${encodeURIComponent('(*[')}`, admin);
      expect(r.status).toBe(200);
      expect(r.data).toHaveLength(0);
    }],
  ], async (scenario) => { await scenario(); });

  const total = async (path: string) => (await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${admin}` } }).then((r) => r.json() as Promise<any>)).pagination.total as number;
  cases('K3', 'Số liệu tổng quan khớp với danh sách chi tiết', [
    ['tổng số booking', async () => expect((await api('GET', '/admin/dashboard', admin)).data.totalBookings).toBe(await total('/admin/bookings?limit=1'))],
    ['tổng số người dùng', async () => expect((await api('GET', '/admin/dashboard', admin)).data.totalUsers).toBe(await total('/admin/users?limit=1'))],
    ['số hồ sơ chờ duyệt', async () => expect((await api('GET', '/admin/dashboard', admin)).data.pendingGuides).toBe(await total('/admin/guides/pending?limit=1'))],
    ['số booking đã hoàn thành', async () => expect((await api('GET', '/admin/dashboard', admin)).data.completedBookings).toBe(await total('/admin/bookings?status=COMPLETED&limit=1'))],
    ['số guide đang hoạt động (đã duyệt)', async () => expect((await api('GET', '/admin/dashboard', admin)).data.totalGuides).toBe(await total('/guides?limit=1'))],
  ], async (check) => { await check(); });

  cases('K4', 'Lọc booking theo trạng thái chỉ trả đúng trạng thái đó', [
    ['COMPLETED', 'COMPLETED'], ['CANCELLED', 'CANCELLED'], ['PENDING', 'PENDING'], ['CONFIRMED', 'CONFIRMED'], ['REJECTED', 'REJECTED'],
  ], async (status) => {
    const rows = (await api('GET', `/admin/bookings?status=${status}&limit=200`, admin)).data as any[];
    expect(rows.every((b) => b.status === status)).toBe(true);
  });

  cases('K5', 'API quản trị chỉ cho admin (du khách 403, guide 403, chưa đăng nhập 401)', [
    ['tổng quan', ['GET', '/admin/dashboard']],
    ['báo cáo', ['GET', '/admin/reports']],
    ['danh sách người dùng', ['GET', '/admin/users']],
    ['danh sách booking', ['GET', '/admin/bookings']],
    ['yêu cầu rút tiền', ['GET', '/admin/withdrawals']],
  ], async ([method, route]) => {
    const g = await registerUser('GUIDE', 'khong-phai-admin');
    expect((await api(method, route, tourist)).status).toBe(403);
    expect((await api(method, route, g.token)).status).toBe(403);
    expect((await api(method, route, null)).status).toBe(401);
    expect((await api(method, route, admin)).status).toBe(200);
  });
});

// ---------------------------------------------------------------- Nhóm N – Khám phá
test.describe('Nhóm N – Khám phá địa điểm & hướng dẫn viên', () => {
  const get = (path: string, params: Record<string, string | number>) =>
    api('GET', `${path}?${Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`).join('&')}`, tourist);
  const locations = (r: any) => (r.data.locations ?? r.data) as any[];

  cases('N1', 'Lọc địa điểm theo thành phố', [
    ['Hà Nội', { city: 'Hà Nội', min: 1 }],
    ['Đà Nẵng', { city: 'Đà Nẵng', min: 1 }],
    ['Hồ Chí Minh', { city: 'Hồ Chí Minh', min: 1 }],
    ['Huế', { city: 'Huế', min: 1 }],
    ['thành phố không có → danh sách rỗng', { city: 'Thành phố không tồn tại', min: 0 }],
  ], async ({ city, min }) => {
    const rows = locations(await get('/locations', { city, limit: 100 }));
    if (min) expect(rows.length).toBeGreaterThanOrEqual(min);
    else expect(rows).toHaveLength(0);
    expect(rows.every((l) => l.city.toLowerCase().includes(city.toLowerCase()))).toBe(true);
  });

  cases('N2', 'Tìm địa điểm theo tên', [
    ['gõ đủ dấu "Hồ Hoàn Kiếm" tìm thấy', { q: 'Hồ Hoàn Kiếm', hit: true }],
    ['gõ thường một phần "hoàn kiếm" tìm thấy', { q: 'hoàn kiếm', hit: true }],
    ['ký tự "(" không gây lỗi', { q: '(', hit: false }],
    ['ký tự "[abc" không gây lỗi', { q: '[abc', hit: false }],
    ['".*" được hiểu là chữ thường, không khớp mọi thứ', { q: '.*', hit: false }],
  ], async ({ q, hit }) => {
    const r = await get('/locations', { search: q });
    expect(r.status).toBe(200);
    const rows = locations(r);
    if (hit) expect(rows.some((l) => /Hoàn Kiếm/i.test(l.name))).toBe(true);
    else expect(rows).toHaveLength(0);
  });

  cases('N3', 'Lọc địa điểm theo loại', [
    ['ẩm thực (food)', { c: 'food', min: 1 }],
    ['văn hoá (culture)', { c: 'culture', min: 1 }],
    ['thiên nhiên (nature)', { c: 'nature', min: 1 }],
    ['mua sắm (shopping)', { c: 'shopping', min: 0 }],
    ['loại không tồn tại → rỗng, không lỗi', { c: 'khong_co', min: 0 }],
  ], async ({ c, min }) => {
    const r = await get('/locations', { category: c, limit: 100 });
    expect(r.status).toBe(200);
    const rows = locations(r);
    expect(rows.length).toBeGreaterThanOrEqual(min);
    expect(rows.every((l) => l.category === c.toUpperCase())).toBe(true);
  });

  const dist = (l: any, lat: number, lng: number) => { const [lo, la] = l.coordinates.coordinates; return Math.hypot(la - lat, (lo - lng) * Math.cos(lat * Math.PI / 180)) * 111320; };
  cases('N4', 'Địa điểm gần bạn', [
    ['quanh Hà Nội: xếp từ gần đến xa', { lat: 21.0285, lng: 105.8542, max: 30000, limit: 50, expect: 'sorted' }],
    ['quanh TP. Hồ Chí Minh: xếp từ gần đến xa', { lat: 10.7769, lng: 106.7009, max: 30000, limit: 50, expect: 'sorted' }],
    ['bán kính 500 m: tất cả đều trong bán kính', { lat: 21.0285, lng: 105.8542, max: 500, limit: 50, expect: 'within' }],
    ['giới hạn 3 kết quả: không quá 3', { lat: 21.0285, lng: 105.8542, max: 30000, limit: 3, expect: 'limit' }],
    ['thiếu toạ độ: bị từ chối (400)', { expect: 'missing' }],
  ], async (v) => {
    if (v.expect === 'missing') { expect((await get('/locations/nearby', {})).status).toBe(400); return; }
    const rows = (await get('/locations/nearby', { lat: v.lat!, lng: v.lng!, maxDistance: v.max!, limit: v.limit! })).data as any[];
    if (v.expect === 'limit') { expect(rows.length).toBeLessThanOrEqual(3); expect(rows.length).toBeGreaterThan(0); return; }
    const d = rows.map((l) => dist(l, v.lat!, v.lng!));
    if (v.expect === 'sorted') { expect(rows.length).toBeGreaterThan(0); expect([...d].sort((a, b) => a - b)).toEqual(d); }
    if (v.expect === 'within') expect(d.every((x) => x <= v.max! * 1.05)).toBe(true);
  });

  cases('N5', 'Danh sách hướng dẫn viên', [
    ['chỉ hiện guide đã duyệt (guide chờ duyệt không hiện)', async () => {
      const g = await registerUser('GUIDE', 'chua-duyet-list'); await submitGuideApplication(g.token);
      expect(((await get('/guides', { limit: 200 })).data as any[]).some((x) => x.userId?.email === g.email)).toBe(false);
    }],
    ['lọc giá tối đa 70.000 ₫/giờ', async () => {
      const rows = (await get('/guides', { maxRate: 70000, limit: 200 })).data as any[];
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.every((x) => x.hourlyRate <= 70000)).toBe(true);
    }],
    ['sắp xếp giá tăng dần', async () => {
      const prices = ((await get('/guides', { sortBy: 'price', limit: 200 })).data as any[]).map((x) => x.hourlyRate);
      expect([...prices].sort((a, b) => a - b)).toEqual(prices);
    }],
    ['sắp xếp theo số chuyến giảm dần', async () => {
      const tours = ((await get('/guides', { sortBy: 'tours', limit: 200 })).data as any[]).map((x) => x.totalTours);
      expect([...tours].sort((a, b) => b - a)).toEqual(tours);
    }],
    ['lọc theo khu vực Hà Nội', async () => {
      const rows = (await get('/guides', { city: 'Hà Nội', limit: 200 })).data as any[];
      expect(rows.length).toBeGreaterThan(0);
      expect(rows.every((x) => (x.areas as string[]).some((a) => /Hà Nội/i.test(a)))).toBe(true);
    }],
  ], async (scenario) => { await scenario(); });
});
