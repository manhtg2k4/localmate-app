import { test, expect } from '@playwright/test';
import { ACCOUNTS, api, cases, createApprovedGuide, createBooking, isoDay, payBooking, rawFetch, registerUser, tokenFor, type TestGuide, type TestUser } from './helpers';

let guide: TestGuide;
let tourist: TestUser;
let stranger: TestUser;
let admin = '';

test.beforeAll(async () => {
  guide = await createApprovedGuide('hdv-lichRev', 60000, 410000);
  tourist = await registerUser('TOURIST', 'khach-rev');
  stranger = await registerUser('TOURIST', 'khach-la');
  admin = await tokenFor(ACCOUNTS.admin.email, ACCOUNTS.admin.password);
});

// ---------------------------------------------------------------- Nhóm H – Lịch rảnh
const slot = (start: string, end: string, available = true) => ({ startTime: start, endTime: end, status: available ? 'available' : 'blocked' });
const putSchedule = (tok: string | null, date: unknown, slots: unknown) => api('PUT', '/guides/me/schedule', tok, { date, slots });
const monthOf = (date: string) => `month=${Number(date.slice(5, 7))}&year=${date.slice(0, 4)}`;
const readMonth = async (date: string, who = tourist.token) => (await api('GET', `/guides/${guide.profileId}/schedule?${monthOf(date)}`, who)).data as any[];
const recordOf = async (date: string) => (await readMonth(date)).filter((s) => String(s.date).startsWith(date));
const lastDayOfMonth = () => { const n = new Date(); return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 0)).toISOString().slice(0, 10); };
const firstDayNextMonth = () => { const n = new Date(); return new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 1)).toISOString().slice(0, 10); };

test.describe('Nhóm H – Lịch rảnh của guide', () => {
  cases('H1', 'Lưu lịch một ngày rồi đọc lại đúng khung giờ', [
    ['ngày mai', () => isoDay(1)],
    ['5 ngày nữa', () => isoDay(5)],
    ['20 ngày nữa', () => isoDay(20)],
    ['ngày CUỐI của tháng này', lastDayOfMonth],
    ['ngày ĐẦU của tháng sau (xem ở tháng sau)', firstDayNextMonth],
  ], async (pickDay) => {
    const day = pickDay();
    expect((await putSchedule(guide.token, day, [slot('08:00', '10:00'), slot('13:00', '15:00')])).status).toBe(200);
    const records = await recordOf(day);
    expect(records).toHaveLength(1);
    expect(records[0].slots.map((s: any) => s.startTime)).toEqual(['08:00', '13:00']);
  });

  cases<unknown>('H2', 'Danh sách khung giờ sai kiểu bị từ chối (400)', [
    ['chuỗi chữ', 'khong-phai-mang'],
    ['đối tượng', { startTime: '08:00' }],
    ['null', null],
    ['số', 123],
    ['không gửi trường slots', undefined],
  ], async (slots) => {
    expect((await putSchedule(guide.token, isoDay(2), slots)).status).toBe(400);
  });

  cases<unknown>('H3', 'Ngày không hợp lệ bị từ chối (400)', [
    ['chuỗi chữ', 'khong-phai-ngay'],
    ['rỗng', ''],
    ['tháng 13 ngày 45', '2026-13-45'],
    ['30 tháng 2', '2026-02-30'],
    ['không gửi trường date', undefined],
  ], async (date) => {
    expect((await putSchedule(guide.token, date, [slot('08:00', '10:00')])).status).toBe(400);
  });

  cases('H4', 'Ai được sửa và xem lịch rảnh', [
    ['du khách sửa lịch bị từ chối (403)', async () => (await putSchedule(tourist.token, isoDay(2), [slot('08:00', '10:00')])).status === 403],
    ['quản trị viên sửa lịch bị từ chối (403)', async () => (await putSchedule(admin, isoDay(2), [slot('08:00', '10:00')])).status === 403],
    ['chưa đăng nhập bị từ chối (401)', async () => (await putSchedule(null, isoDay(2), [slot('08:00', '10:00')])).status === 401],
    ['guide bị khoá bị từ chối', async () => {
      const g = await createApprovedGuide('hdv-khoa-lich');
      await api('PUT', `/admin/users/${g.id}/block`, admin);
      return [401, 403].includes((await putSchedule(g.token, isoDay(2), [slot('08:00', '10:00')])).status);
    }],
    ['du khách xem được lịch của guide (200)', async () => (await api('GET', `/guides/${guide.profileId}/schedule?${monthOf(isoDay(2))}`, tourist.token)).status === 200],
  ], async (check) => { expect(await check()).toBe(true); });

  cases('H5', 'Lưu lịch nhiều lần cho cùng một ngày', [
    ['lưu lại cùng ngày thì thay thế khung giờ cũ', async () => {
      await putSchedule(guide.token, isoDay(6), [slot('08:00', '10:00'), slot('13:00', '15:00')]);
      await putSchedule(guide.token, isoDay(6), [slot('18:00', '20:00')]);
      const r = await recordOf(isoDay(6));
      expect(r).toHaveLength(1);
      expect(r[0].slots.map((s: any) => s.startTime)).toEqual(['18:00']);
    }],
    ['lưu mảng rỗng: xoá hết khung giờ của ngày đó', async () => {
      await putSchedule(guide.token, isoDay(7), [slot('08:00', '10:00')]);
      expect((await putSchedule(guide.token, isoDay(7), [])).status).toBe(200);
      const r = await recordOf(isoDay(7));
      expect(r.length === 0 || r[0].slots.length === 0).toBe(true);
    }],
    ['lưu 3 lần liên tiếp vẫn chỉ một bản ghi', async () => {
      for (const s of ['08:00', '09:00', '10:00']) await putSchedule(guide.token, isoDay(8), [slot(s, '12:00')]);
      expect(await recordOf(isoDay(8))).toHaveLength(1);
    }],
    ['khung giờ đóng (không rảnh) được lưu đúng trạng thái "blocked"', async () => {
      await putSchedule(guide.token, isoDay(9), [slot('08:00', '10:00', false)]);
      expect((await recordOf(isoDay(9)))[0].slots[0].status).toBe('blocked');
    }],
    ['các ngày độc lập: sửa ngày này không đổi ngày kia', async () => {
      await putSchedule(guide.token, isoDay(10), [slot('08:00', '10:00')]);
      await putSchedule(guide.token, isoDay(11), [slot('14:00', '16:00')]);
      await putSchedule(guide.token, isoDay(11), [slot('19:00', '21:00')]);
      expect((await recordOf(isoDay(10)))[0].slots[0].startTime).toBe('08:00');
    }],
  ], async (scenario) => { await scenario(); });
});

// ---------------------------------------------------------------- Nhóm I – Đánh giá
const completedBooking = async (who: TestUser, g: TestGuide, day: number) => {
  const b = (await createBooking(who.token, g.profileId, day, '09:00', '12:00')).data;
  await payBooking(who.token, b._id);
  await api('PUT', `/bookings/${b._id}/confirm`, g.token);
  await api('PUT', `/bookings/${b._id}/complete`, g.token);
  return b._id as string;
};
const rate = (tok: string | null, bookingId: string, rating: unknown, comment: unknown = 'tốt') => api('POST', '/reviews', tok, { bookingId, rating, comment });
/** A fresh guide with one completed booking per rating, each from a different new tourist. */
const guideWithReviews = async (ratings: number[]) => {
  const g = await createApprovedGuide('hdv-diem');
  const reviews: any[] = [];
  for (let i = 0; i < ratings.length; i++) {
    const t = await registerUser('TOURIST', `dg${i}`);
    const id = await completedBooking(t, g, 20 + i);
    reviews.push({ ...(await rate(t.token, id, ratings[i])).data, tourist: t });
  }
  return { g, reviews };
};

test.describe('Nhóm I – Đánh giá', () => {
  cases<unknown>('I1', 'Điểm đánh giá không hợp lệ bị từ chối (400)', [
    ['điểm 0', 0],
    ['điểm 6', 6],
    ['điểm âm -1', -1],
    ['điểm là chữ "năm"', 'năm'],
    ['điểm là null', null],
  ], async (rating) => {
    const id = await completedBooking(tourist, guide, 40 + Math.floor(Math.random() * 40));
    expect((await rate(tourist.token, id, rating)).status).toBe(400);
    expect((await rate(tourist.token, id, 5)).status).toBe(201); // a valid rating still works afterwards
  });

  cases('I2', 'Ai không được đánh giá', [
    ['du khách khác (không phải khách của booking) – 400', async (id: string) => (await rate(stranger.token, id, 5)).status === 400],
    ['hướng dẫn viên – 403', async (id: string) => (await rate(guide.token, id, 5)).status === 403],
    ['quản trị viên – 403', async (id: string) => (await rate(admin, id, 5)).status === 403],
    ['chưa đăng nhập – 401', async (id: string) => (await rate(null, id, 5)).status === 401],
    ['booking CHƯA hoàn thành – 400', async () => {
      const b = (await createBooking(tourist.token, guide.profileId, 90)).data;
      return (await rate(tourist.token, b._id, 5)).status === 400;
    }],
  ], async (check) => {
    const id = await completedBooking(tourist, guide, 100 + Math.floor(Math.random() * 40));
    expect(await check(id)).toBe(true);
  });

  cases('I3', 'Điểm trung bình và số lượt đánh giá của guide cập nhật đúng', [
    ['1 đánh giá: 5 sao → 5', { ratings: [5], avg: 5 }],
    ['2 đánh giá: 5 và 4 → 4,5', { ratings: [5, 4], avg: 4.5 }],
    ['3 đánh giá: 5, 4, 3 → 4', { ratings: [5, 4, 3], avg: 4 }],
    ['4 đánh giá 1 sao → 1', { ratings: [1, 1, 1, 1], avg: 1 }],
    ['5 đánh giá: 5, 5, 4, 4, 2 → 4', { ratings: [5, 5, 4, 4, 2], avg: 4 }],
  ], async ({ ratings, avg }) => {
    const { g } = await guideWithReviews(ratings);
    const profile = (await api('GET', `/guides/${g.profileId}`, tourist.token)).data;
    expect(profile.totalReviews).toBe(ratings.length);
    expect(profile.ratingAvg).toBe(avg);
  });

  cases('I4', 'Admin ẩn đánh giá: biến khỏi hồ sơ guide, điểm tính lại', [
    ['[5, 1] ẩn đánh giá 1 sao → điểm 5', { ratings: [5, 1], hide: 1, avg: 5, count: 1, twice: false }],
    ['[4, 2] ẩn đánh giá 4 sao → điểm 2', { ratings: [4, 2], hide: 0, avg: 2, count: 1, twice: false }],
    ['[5, 3, 1] ẩn đánh giá 1 sao → điểm 4', { ratings: [5, 3, 1], hide: 2, avg: 4, count: 2, twice: false }],
    ['chỉ có 1 đánh giá, ẩn đi → điểm 0, 0 lượt', { ratings: [3], hide: 0, avg: 0, count: 0, twice: false }],
    ['ẩn hai lần cùng một đánh giá → kết quả không đổi', { ratings: [5, 1], hide: 1, avg: 5, count: 1, twice: true }],
  ], async ({ ratings, hide, avg, count, twice }) => {
    const { g, reviews } = await guideWithReviews(ratings);
    expect((await api('PUT', `/admin/reviews/${reviews[hide]._id}/hide`, admin, { reason: 'ngôn từ không phù hợp' })).status).toBe(200);
    if (twice) expect((await api('PUT', `/admin/reviews/${reviews[hide]._id}/hide`, admin, { reason: 'ẩn lại' })).status).toBe(200);
    const shown = (await api('GET', `/reviews/guide/${g.profileId}`, tourist.token)).data as any[];
    expect(shown.map((r) => r._id)).not.toContain(reviews[hide]._id);
    expect(shown).toHaveLength(count);
    const profile = (await api('GET', `/guides/${g.profileId}`, tourist.token)).data;
    expect(profile.ratingAvg).toBe(avg);
    expect(profile.totalReviews).toBe(count);
  });

  cases('I5', 'Gửi đánh giá lặp, song song và giới hạn nhận xét', [
    ['gửi hai lần cho cùng booking → 409', async (id: string) => { await rate(tourist.token, id, 5); return (await rate(tourist.token, id, 4)).status === 409; }],
    ['gửi 3 lần song song → đúng 1 lần thành công', async (id: string) => {
      const res = await Promise.all([1, 2, 3].map(() => rate(tourist.token, id, 5)));
      return res.filter((r) => r.status === 201).length === 1 && res.every((r) => r.status < 500);
    }],
    ['nhận xét 501 ký tự → 400', async (id: string) => (await rate(tourist.token, id, 5, 'a'.repeat(501))).status === 400],
    ['nhận xét đúng 500 ký tự → 201', async (id: string) => (await rate(tourist.token, id, 5, 'a'.repeat(500))).status === 201],
    ['chỉ chấm sao, không có nhận xét → 201', async (id: string) => (await rate(tourist.token, id, 4, undefined)).status === 201],
  ], async (check) => {
    const id = await completedBooking(tourist, guide, 200 + Math.floor(Math.random() * 50));
    expect(await check(id)).toBe(true);
  });
});

// ---------------------------------------------------------------- Nhóm J – Yêu thích
let locationIds: string[] = [];
test.describe('Nhóm J – Yêu thích', () => {
  test.beforeAll(async () => {
    const locs = (await api('GET', '/locations?limit=10', tourist.token)).data;
    locationIds = ((locs.locations ?? locs) as any[]).map((l) => l._id);
  });
  const toggle = (tok: string | null, targetId: unknown, targetType: unknown = 'location') => api('POST', '/bookmarks/toggle', tok, { targetId, targetType });
  const list = async (tok: string) => (await api('GET', '/bookmarks', tok)).data as any[];

  cases('J1', 'Bấm tim thêm / bỏ đúng', [
    ['địa điểm: thêm rồi bỏ', async () => {
      const u = await registerUser('TOURIST', 'tim1');
      expect((await toggle(u.token, locationIds[0])).data.bookmarked).toBe(true);
      expect((await toggle(u.token, locationIds[0])).data.bookmarked).toBe(false);
      expect(await list(u.token)).toHaveLength(0);
    }],
    ['guide: thêm rồi bỏ', async () => {
      const u = await registerUser('TOURIST', 'tim2');
      expect((await toggle(u.token, guide.profileId, 'guide')).data.bookmarked).toBe(true);
      expect((await list(u.token))[0].targetType).toBe('guide');
      expect((await toggle(u.token, guide.profileId, 'guide')).data.bookmarked).toBe(false);
    }],
    ['bấm 3 lần: kết thúc ở trạng thái đã thích', async () => {
      const u = await registerUser('TOURIST', 'tim3');
      for (let i = 0; i < 3; i++) await toggle(u.token, locationIds[1]);
      expect(await list(u.token)).toHaveLength(1);
    }],
    ['hai địa điểm khác nhau độc lập', async () => {
      const u = await registerUser('TOURIST', 'tim4');
      await toggle(u.token, locationIds[0]); await toggle(u.token, locationIds[1]);
      await toggle(u.token, locationIds[0]);
      expect((await list(u.token)).map((x) => x.targetId)).toEqual([locationIds[1]]);
    }],
    ['thích cả guide lẫn địa điểm: danh sách có đủ hai loại', async () => {
      const u = await registerUser('TOURIST', 'tim5');
      await toggle(u.token, locationIds[0]); await toggle(u.token, guide.profileId, 'guide');
      expect((await list(u.token)).map((x) => x.targetType).sort()).toEqual(['guide', 'location']);
    }],
  ], async (scenario) => { await scenario(); });

  cases<unknown>('J2', 'Dữ liệu yêu thích sai bị từ chối', [
    ['loại lạ "hotel" (400)', { targetType: 'hotel', targetId: () => locationIds[0], status: 400 }],
    ['loại là null (400)', { targetType: null, targetId: () => locationIds[0], status: 400 }],
    ['thiếu mã (400)', { targetType: 'location', targetId: () => undefined, status: 400 }],
    ['mã sai định dạng "abc" (400)', { targetType: 'location', targetId: () => 'abc', status: 400 }],
    ['mã hợp lệ nhưng không tồn tại (404)', { targetType: 'location', targetId: () => '64b000000000000000000000', status: 404 }],
  ], async (v) => {
    const { targetType, targetId, status } = v as { targetType: unknown; targetId: () => unknown; status: number };
    const u = await registerUser('TOURIST', 'timsai');
    expect((await toggle(u.token, targetId(), targetType)).status).toBe(status);
    expect(await list(u.token)).toHaveLength(0);
  });

  cases('J3', 'Yêu thích của mỗi người tách biệt', [
    ['danh sách của người này không lộ sang người khác', async () => {
      const a = await registerUser('TOURIST', 'a1'); const b = await registerUser('TOURIST', 'b1');
      await toggle(a.token, locationIds[0]);
      expect(await list(b.token)).toHaveLength(0);
    }],
    ['người này bỏ thích không ảnh hưởng người kia', async () => {
      const a = await registerUser('TOURIST', 'a2'); const b = await registerUser('TOURIST', 'b2');
      await toggle(a.token, locationIds[0]); await toggle(b.token, locationIds[0]);
      await toggle(a.token, locationIds[0]);
      expect(await list(a.token)).toHaveLength(0);
      expect(await list(b.token)).toHaveLength(1);
    }],
    ['không xoá được mục yêu thích của người khác bằng mã mục đó', async () => {
      const a = await registerUser('TOURIST', 'a3'); const b = await registerUser('TOURIST', 'b3');
      await toggle(a.token, locationIds[0]);
      const itemId = (await list(a.token))[0]._id;
      await api('DELETE', `/bookmarks/${itemId}`, b.token);
      expect(await list(a.token)).toHaveLength(1);
    }],
    ['chưa đăng nhập không xem được (401)', async () => {
      expect((await rawFetch('/bookmarks')).status).toBe(401);
    }],
    ['xoá mục của chính mình bằng mã mục', async () => {
      const a = await registerUser('TOURIST', 'a5');
      await toggle(a.token, locationIds[0]);
      expect((await api('DELETE', `/bookmarks/${(await list(a.token))[0]._id}`, a.token)).status).toBe(200);
      expect(await list(a.token)).toHaveLength(0);
    }],
  ], async (scenario) => { await scenario(); });

  cases('J4', 'Địa điểm bị admin ẩn hoặc bật lại', [
    ['địa điểm bị ẩn không còn trong danh sách yêu thích', async () => {
      const u = await registerUser('TOURIST', 'an1');
      const loc = (await api('POST', '/admin/locations', admin, { name: `Điểm ẩn ${Date.now()}`, city: 'Hà Nội', description: 'thử', category: 'CULTURE', address: 'x' })).data;
      await toggle(u.token, loc._id);
      expect((await list(u.token)).some((x) => x.targetId === loc._id)).toBe(true);
      await api('PUT', `/admin/locations/${loc._id}`, admin, { isActive: false });
      expect((await list(u.token)).some((x) => x.targetId === loc._id)).toBe(false);
    }],
    ['bật lại địa điểm thì xuất hiện lại', async () => {
      const u = await registerUser('TOURIST', 'an2');
      const loc = (await api('POST', '/admin/locations', admin, { name: `Điểm bật lại ${Date.now()}`, city: 'Hà Nội', description: 'thử', category: 'FOOD', address: 'x' })).data;
      await toggle(u.token, loc._id);
      await api('PUT', `/admin/locations/${loc._id}`, admin, { isActive: false });
      await api('PUT', `/admin/locations/${loc._id}`, admin, { isActive: true });
      expect((await list(u.token)).some((x) => x.targetId === loc._id)).toBe(true);
    }],
    ['ẩn 1 trong 2 địa điểm: chỉ còn địa điểm kia', async () => {
      const u = await registerUser('TOURIST', 'an3');
      const loc = (await api('POST', '/admin/locations', admin, { name: `Điểm 3 ${Date.now()}`, city: 'Hà Nội', description: 'thử', category: 'NATURE', address: 'x' })).data;
      await toggle(u.token, loc._id); await toggle(u.token, locationIds[0]);
      await api('DELETE', `/admin/locations/${loc._id}`, admin);
      expect((await list(u.token)).map((x) => x.targetId)).toEqual([locationIds[0]]);
    }],
    ['địa điểm bị ẩn cũng biến khỏi danh sách của người khác đã thích', async () => {
      const a = await registerUser('TOURIST', 'an4a'); const b = await registerUser('TOURIST', 'an4b');
      const loc = (await api('POST', '/admin/locations', admin, { name: `Điểm 4 ${Date.now()}`, city: 'Hà Nội', description: 'thử', category: 'SHOPPING', address: 'x' })).data;
      await toggle(a.token, loc._id); await toggle(b.token, loc._id);
      await api('DELETE', `/admin/locations/${loc._id}`, admin);
      expect((await list(a.token)).length + (await list(b.token)).length).toBe(0);
    }],
    ['yêu thích guide hiển thị tên guide trong danh sách', async () => {
      const u = await registerUser('TOURIST', 'an5');
      await toggle(u.token, guide.profileId, 'guide');
      expect((await list(u.token))[0].name).toBe(guide.name);
    }],
  ], async (scenario) => { await scenario(); });

  cases('J5', 'Bấm tim dồn dập và song song', [
    ['6 lần song song trên một địa điểm: không lỗi 500, kết quả cuối 0 hoặc 1', async () => {
      const u = await registerUser('TOURIST', 'dd1');
      const res = await Promise.all(Array.from({ length: 6 }, () => toggle(u.token, locationIds[0])));
      expect(res.every((r) => r.status < 500)).toBe(true);
      expect((await list(u.token)).length).toBeLessThanOrEqual(1);
    }],
    ['hai người cùng bấm một địa điểm song song: mỗi người có bản ghi riêng', async () => {
      const a = await registerUser('TOURIST', 'dd2a'); const b = await registerUser('TOURIST', 'dd2b');
      await Promise.all([toggle(a.token, locationIds[0]), toggle(b.token, locationIds[0])]);
      expect([(await list(a.token)).length, (await list(b.token)).length]).toEqual([1, 1]);
    }],
    ['thích 5 địa điểm khác nhau song song: đủ 5', async () => {
      const u = await registerUser('TOURIST', 'dd3');
      await Promise.all(locationIds.slice(0, 5).map((id) => toggle(u.token, id)));
      expect(await list(u.token)).toHaveLength(5);
    }],
    ['bấm liên tiếp 20 lần: số chẵn thì kết thúc ở trạng thái bỏ thích', async () => {
      const u = await registerUser('TOURIST', 'dd4');
      for (let i = 0; i < 20; i++) await toggle(u.token, locationIds[2]);
      expect(await list(u.token)).toHaveLength(0);
    }],
    ['thích guide và địa điểm song song: có cả hai', async () => {
      const u = await registerUser('TOURIST', 'dd5');
      await Promise.all([toggle(u.token, locationIds[0]), toggle(u.token, guide.profileId, 'guide')]);
      expect(await list(u.token)).toHaveLength(2);
    }],
  ], async (scenario) => { await scenario(); });
});
