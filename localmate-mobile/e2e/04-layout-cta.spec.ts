import { test, expect } from '@playwright/test';
import { ACCOUNTS, T as tr, api, coveredByTabBar, guideProfileId, loginMobile, tokenFor, MOBILE } from './helpers';

const exact = (s: string) => new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
const startsWith = (s: string) => new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

/** Regression: the floating tab bar must never sit on top of a screen's primary button. */
test.describe('Nút chính không bị thanh tab che', () => {
  test('Tourist: chi tiết guide, tạo booking, thanh toán, chi tiết booking, đánh giá, chat', async ({ page }) => {
    const tTok = await tokenFor(ACCOUNTS.tourist.email);
    const gTok = await tokenFor(ACCOUNTS.guide.email);
    const GID = await guideProfileId(gTok);
    const mine = (await api('GET', '/bookings?limit=50', tTok)).data as any[];
    const pending = mine.find((b) => b.status === 'PENDING');
    const completed = mine.find((b) => b.status === 'COMPLETED');

    await loginMobile(page, ACCOUNTS.tourist.email, ACCOUNTS.tourist.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });

    const checks: Array<[string, string, RegExp]> = [
      ['guide detail', `/guides/${GID}`, exact(tr('touristDiscovery_bookThisGuide'))],
      ['create booking', `/booking/create?guideId=${GID}`, startsWith(tr('touristBooking_selectDateToContinue'))],
    ];
    if (pending) checks.push(['payment', `/booking/payment?bookingId=${pending._id}`, startsWith('Thanh toán ')]);
    if (pending) checks.push(['booking detail', `/booking/${pending._id}`, exact(tr('touristBooking_cancelBooking'))]);
    if (completed) checks.push(['review', `/review/${completed._id}`, exact(tr('touristBooking_submitReview'))]);

    for (const [name, url, re] of checks) {
      await page.goto(MOBILE + url);
      await page.getByText(re).locator('visible=true').first().waitFor({ timeout: 40000 });
      expect(await coveredByTabBar(page, re), `${name}: primary button is under the tab bar`).toBe(false);
    }
    // Chat: no tab bar at all on the screen (input must stay reachable)
    if (pending) {
      await page.goto(`${MOBILE}/chat/${pending._id}`);
      await page.locator(`input[placeholder="${tr('touristBooking_typeMessage')}"]`).locator('visible=true').first().waitFor({ timeout: 40000 });
      await expect(page.locator('[role=tab]').locator('visible=true')).toHaveCount(0);
    }
  });

  test('Guide: Accept Request / Mark Completed không bị che', async ({ page }) => {
    const gTok = await tokenFor(ACCOUNTS.guide.email);
    const list = (await api('GET', '/bookings/guide/list?limit=50', gTok)).data as any[];
    const pend = list.find((b) => b.status === 'PENDING');
    const conf = list.find((b) => b.status === 'CONFIRMED');
    await loginMobile(page, ACCOUNTS.guide.email, ACCOUNTS.guide.password);
    await page.waitForSelector('[role=tab]', { timeout: 40000 });
    for (const [b, re] of [[pend, exact(tr('guideBooking_acceptRequest'))], [conf, exact(tr('guideBooking_markCompleted'))]] as const) {
      if (!b) continue;
      await page.goto(`${MOBILE}/bookings/${b._id}`);
      await page.getByText(re).locator('visible=true').first().waitFor({ timeout: 40000 });
      expect(await coveredByTabBar(page, re), `guide ${re}: under the tab bar`).toBe(false);
    }
  });
});
