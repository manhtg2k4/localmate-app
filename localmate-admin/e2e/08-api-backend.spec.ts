import { test, expect } from '@playwright/test';
import { BACKEND_API_URL } from './fixtures/test-helpers';

test.describe('Module 8: Kiểm thử API Backend & Bảo mật Phân quyền', () => {

  test('TC-API-01: Xác thực Admin, từ chối sai mật khẩu (401) & chặn phân quyền Tourist (403)', async ({ request }) => {
    // 1. Admin login hợp lệ -> 200
    const adminLoginRes = await request.post(`${BACKEND_API_URL}/auth/login`, {
      data: { email: 'admin@localmate.com', password: 'admin123' },
    });
    expect(adminLoginRes.status()).toBe(200);
    const adminBody = await adminLoginRes.json();
    expect(adminBody.data.accessToken).toBeTruthy();
    expect(adminBody.data.user.role).toBe('ADMIN');

    // 2. Sai mật khẩu -> 401
    const wrongPassRes = await request.post(`${BACKEND_API_URL}/auth/login`, {
      data: { email: 'admin@localmate.com', password: 'wrong_password' },
    });
    expect(wrongPassRes.status()).toBe(401);

    // 3. Không có token gọi route Admin -> 401
    const unauthAdminRes = await request.get(`${BACKEND_API_URL}/admin/dashboard`);
    expect(unauthAdminRes.status()).toBe(401);

    // 4. Tourist gọi route Admin -> 403 Forbidden
    const touristLoginRes = await request.post(`${BACKEND_API_URL}/auth/login`, {
      data: { email: 'tourist@test.com', password: 'password123' },
    });
    expect(touristLoginRes.status()).toBe(200);
    const touristToken = (await touristLoginRes.json()).data.accessToken;

    const forbiddenAdminRes = await request.get(`${BACKEND_API_URL}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${touristToken}` },
    });
    expect(forbiddenAdminRes.status()).toBe(403);
  });

  test('TC-API-02: Kiểm tra API Địa điểm (/locations), HDV (/guides) & Admin Bookings (/admin/bookings)', async ({ request }) => {
    // 1. Chưa xác thực -> phải trả 401
    const unauthLoc = await request.get(`${BACKEND_API_URL}/locations?limit=5`);
    expect(unauthLoc.status()).toBe(401);

    const loginRes = await request.post(`${BACKEND_API_URL}/auth/login`, {
      data: { email: 'admin@localmate.com', password: 'admin123' },
    });
    expect(loginRes.status()).toBe(200);
    const adminToken = (await loginRes.json()).data.accessToken;
    const authHeaders = { Authorization: `Bearer ${adminToken}` };

    const locRes = await request.get(`${BACKEND_API_URL}/locations?limit=5`, { headers: authHeaders });
    expect(locRes.status()).toBe(200);
    const locBody = await locRes.json();
    expect(Array.isArray(locBody.data)).toBe(true);
    expect(locBody.data.length).toBeGreaterThan(0);

    const guidesRes = await request.get(`${BACKEND_API_URL}/guides?limit=5`, { headers: authHeaders });
    expect(guidesRes.status()).toBe(200);
    const guidesBody = await guidesRes.json();
    expect(Array.isArray(guidesBody.data)).toBe(true);
    expect(guidesBody.data.length).toBeGreaterThan(0);

    const bookingsRes = await request.get(`${BACKEND_API_URL}/admin/bookings?limit=5`, {
      headers: authHeaders,
    });
    expect(bookingsRes.status()).toBe(200);
    const bookingsBody = await bookingsRes.json();
    expect(Array.isArray(bookingsBody.data)).toBe(true);
    expect(bookingsBody.pagination.total).toBeGreaterThan(0);
  });

  test('TC-API-03: Kiểm tra API Gợi ý AI (/ai/recommend) yêu cầu JWT & trả về gợi ý hợp lệ', async ({ request }) => {
    // 1. Không token -> 401
    const unauthRes = await request.post(`${BACKEND_API_URL}/ai/recommend`, {
      data: { preferences: 'Ẩm thực đường phố', city: 'Hà Nội' },
    });
    expect(unauthRes.status()).toBe(401);

    // 2. Đăng nhập Tourist
    const touristLoginRes = await request.post(`${BACKEND_API_URL}/auth/login`, {
      data: { email: 'tourist@test.com', password: 'password123' },
    });
    const touristToken = (await touristLoginRes.json()).data.accessToken;

    // 3. Thiếu preferences -> 400
    const badReqRes = await request.post(`${BACKEND_API_URL}/ai/recommend`, {
      headers: { Authorization: `Bearer ${touristToken}` },
      data: { city: 'Hà Nội' },
    });
    expect(badReqRes.status()).toBe(400);

    // 4. Hợp lệ -> 200 với recommendations (dùng fallback top-rated nếu chưa có Anthropic key)
    const okRes = await request.post(`${BACKEND_API_URL}/ai/recommend`, {
      headers: { Authorization: `Bearer ${touristToken}` },
      data: { preferences: 'Ẩm thực đường phố và chụp ảnh', city: 'Hà Nội' },
    });
    expect(okRes.status()).toBe(200);
    const okBody = await okRes.json();
    expect(Array.isArray(okBody.data.recommendations)).toBe(true);
    expect(okBody.data.recommendations.length).toBeGreaterThan(0);
  });
});
