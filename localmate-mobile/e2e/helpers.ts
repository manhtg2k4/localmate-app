import fs from 'fs';
import path from 'path';
import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { translations } from '../constants/translations';
import { formatVND } from '../lib/currency';

export const MOBILE = 'http://localhost:18082';
export const ADMIN = 'http://localhost:15173';
export const API = 'http://localhost:18080/api/v1';
export const ID_PHOTO = path.join(__dirname, 'fixtures', 'id.jpg');

export const PASSWORD = 'password123';
export const ACCOUNTS = {
  admin: { email: 'admin@localmate.com', password: 'admin123' },
  tourist: { email: 'tourist@test.com', password: PASSWORD },
  tourist2: { email: 'sarah@test.com', password: PASSWORD },
  tourist3: { email: 'kenji@test.com', password: PASSWORD },
  guide: { email: 'guide@test.com', password: PASSWORD },
};

// ---------- Texts: the app is Vietnamese by default, tests look texts up by dictionary key ----------
export { formatVND };
export const T = (key: string, params: Record<string, string | number> = {}, lang: 'vi' | 'en' = 'vi'): string => {
  const dict = translations[lang] as Record<string, string>;
  const raw = dict[key];
  if (raw === undefined) throw new Error(`Missing translation key: ${key}`);
  return raw.replace(/\{(\w+)\}/g, (_, n) => (params[n] !== undefined ? String(params[n]) : `{${n}}`));
};
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Regex for a text containing an {amount} placeholder, e.g. "Thanh toán {amount} & xác nhận tour". */
export const withAmount = (key: string): RegExp => {
  const [head, tail] = T(key, { amount: '@@' }).split('@@');
  return new RegExp('^' + esc(head) + '.*' + esc(tail ?? '') + '$');
};

// ---------- API helpers (state checks + setup) ----------
export async function api<T = any>(method: string, route: string, token?: string | null, body?: unknown): Promise<{ status: number; data: T; message?: string }> {
  const res = await fetch(API + route, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json: any = await res.json().catch(() => ({}));
  return { status: res.status, data: json.data, message: json.message };
}

export async function tokenFor(email: string, password = PASSWORD): Promise<string> {
  const r = await api('POST', '/auth/login', null, { email, password });
  expect(r.status, `login ${email}`).toBe(200);
  return r.data.accessToken;
}

export async function guideProfileId(guideToken: string): Promise<string> {
  const r = await api('GET', '/guides/me/profile', guideToken);
  return r.data._id;
}

export const isoDay = (offsetDays: number) => new Date(Date.now() + offsetDays * 864e5).toISOString().slice(0, 10);

// ---------- Browser helpers ----------
export async function mobilePage(browser: Browser): Promise<{ ctx: BrowserContext; page: Page }> {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, baseURL: MOBILE });
  return { ctx, page: await ctx.newPage() };
}

export async function loginMobile(page: Page, email: string, password: string) {
  await page.goto('/login');
  await page.locator('input[placeholder="name@example.com"]').fill(email);
  await page.locator('input[placeholder="••••••••"]').fill(password);
  await page.getByText('Đăng nhập', { exact: true }).last().click();
}

export async function registerMobile(page: Page, opts: { name: string; email: string; role: 'TOURIST' | 'GUIDE' }) {
  await page.goto('/register');
  await page.locator(`input[placeholder="${T('authProfile_fullNamePlaceholder')}"]`).fill(opts.name);
  await page.locator('input[placeholder="name@example.com"]').fill(opts.email);
  await page.locator(`input[placeholder="${T('authProfile_passwordPlaceholder')}"]`).fill(PASSWORD);
  await page.locator(`input[placeholder="${T('authProfile_nationalityPlaceholder')}"]`).fill('Vietnam');
  if (opts.role === 'GUIDE') await visible(page, T('authProfile_roleGuide')).click();
  // The screen title is also "Create Account": the button is the last visible match.
  await page.getByText(T('authProfile_createAccount'), { exact: true }).locator('visible=true').last().click();
}

export async function loginAdmin(page: Page) {
  await page.goto(`${ADMIN}/login`);
  await page.locator('input').first().fill(ACCOUNTS.admin.email);
  await page.locator('input[type=password]').fill(ACCOUNTS.admin.password);
  await page.getByRole('button').filter({ hasText: /Đăng nhập/ }).click();
  await page.waitForURL(`${ADMIN}/`);
}

/** Expo Router keeps previous stack screens mounted, so only match what is actually on screen. */
export function visible(page: Page, text: string | RegExp, opts: { exact?: boolean } = {}) {
  return page.getByText(text, opts).locator('visible=true').first();
}

/** True when the element's centre is physically covered by the floating tab bar. */
export async function coveredByTabBar(page: Page, textPattern: RegExp): Promise<boolean> {
  return page.evaluate((src) => {
    const re = new RegExp(src);
    const els = [...document.querySelectorAll('div')].filter(
      (e) => e.children.length === 0 && re.test(e.textContent || '') && (e as HTMLElement).offsetParent !== null,
    );
    const el = els[els.length - 1];
    if (!el) throw new Error('element not found: ' + src);
    const b = el.getBoundingClientRect();
    const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2);
    return Boolean(hit && hit.closest('[role=tab]'));
  }, textPattern.source);
}

// ---------- Fresh test data (every call creates its own accounts, so cases never depend on each other) ----------
let counter = 0;
export interface TestUser { email: string; name: string; token: string; refreshToken: string; id: string }

export async function registerUser(role: 'TOURIST' | 'GUIDE', label: string): Promise<TestUser> {
  const unique = `${Date.now()}${++counter}`;
  const email = `${label}.${unique}@test.com`.toLowerCase();
  const name = `${label} ${unique}`;
  const r = await api('POST', '/auth/register', null, { email, password: PASSWORD, fullName: name, nationality: 'Vietnam', role });
  expect(r.status, `register ${email}: ${r.message}`).toBe(201);
  return { email, name, token: r.data.accessToken, refreshToken: r.data.refreshToken, id: r.data.user._id ?? r.data.user.id };
}

/** Sends the guide application with an ID photo (multipart), like the app does. */
export async function submitGuideApplication(token: string, files = true): Promise<{ status: number; message?: string }> {
  const fd = new FormData();
  fd.append('bio', 'Hướng dẫn viên thử nghiệm');
  fd.append('languages', 'Tiếng Việt,Tiếng Anh');
  fd.append('areas', 'Hà Nội');
  fd.append('hourlyRate', '60000');
  fd.append('dailyRate', '410000');
  fd.append('yearsExperience', '2');
  if (files) fd.append('documents', new Blob([fs.readFileSync(ID_PHOTO)], { type: 'image/jpeg' }), 'id.jpg');
  const res = await fetch(`${API}/guides/me/register`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd });
  const json: any = await res.json().catch(() => ({}));
  return { status: res.status, message: json.message };
}

export interface TestGuide extends TestUser { profileId: string }

/** A brand-new guide who is already approved by the admin and has the given rates. */
export async function createApprovedGuide(label = 'guide', hourly = 60000, daily = 410000): Promise<TestGuide> {
  const g = await registerUser('GUIDE', label);
  expect((await submitGuideApplication(g.token)).status).toBe(200);
  const profileId = (await api('GET', '/guides/me/profile', g.token)).data._id as string;
  const admin = await tokenFor(ACCOUNTS.admin.email, ACCOUNTS.admin.password);
  expect((await api('PUT', `/admin/guides/${profileId}/approve`, admin, { approve: true })).status).toBe(200);
  await api('PUT', '/guides/me/profile', g.token, { hourlyRate: hourly, dailyRate: daily });
  return { ...g, profileId };
}

export async function createBooking(touristToken: string, guideProfileId: string, dayOffset: number, start = '09:00', end = '12:00', type: 'HOURLY' | 'DAILY' = 'HOURLY') {
  return api('POST', '/bookings', touristToken, { guideId: guideProfileId, bookingDate: isoDay(dayOffset), startTime: start, endTime: end, type });
}

export async function payBooking(touristToken: string, bookingId: string) {
  await api('POST', '/payments/checkout', touristToken, { bookingId });
  return api('POST', '/payments/confirm', touristToken, { bookingId });
}

// ---------- "5 trường hợp cho mỗi case" ----------
/**
 * One case = five situations. Each situation is its own test ("A1.3 …"), so a failure points at the exact situation.
 */
export function cases<T>(id: string, title: string, items: ReadonlyArray<readonly [string, T]>, run: (value: T, label: string) => Promise<void>) {
  if (items.length !== 5) throw new Error(`${id}: a case must have exactly 5 situations, got ${items.length}`);
  items.forEach(([label, value], i) => {
    test(`${id}.${i + 1} ${title} – ${label}`, async () => { await run(value, label); });
  });
}

/** Same as cases(), for situations that drive the app UI (gets the Playwright page). */
export function casesUI<T>(id: string, title: string, items: ReadonlyArray<readonly [string, T]>, run: (page: Page, value: T, label: string) => Promise<void>) {
  if (items.length !== 5) throw new Error(`${id}: a case must have exactly 5 situations, got ${items.length}`);
  items.forEach(([label, value], i) => {
    test(`${id}.${i + 1} ${title} – ${label}`, async ({ page }) => { await run(page, value, label); });
  });
}

/** Raw request with full control over headers (for token / header edge cases). */
export async function rawFetch(route: string, init: RequestInit = {}) {
  const res = await fetch(API + route, init);
  const json: any = await res.json().catch(() => ({}));
  return { status: res.status, headers: res.headers, body: json };
}
