import { Page, APIRequestContext, expect } from '@playwright/test';

export const BACKEND_API_URL = process.env.BACKEND_URL || 'http://localhost:18080/api/v1';

interface AdminSession {
  accessToken: string;
  user: Record<string, any>;
}

let cachedAdminSession: AdminSession | null = null;

export async function getRealAdminSession(request: APIRequestContext): Promise<AdminSession> {
  if (cachedAdminSession) return cachedAdminSession;
  const res = await request.post(`${BACKEND_API_URL}/auth/login`, {
    data: {
      email: 'admin@localmate.com',
      password: 'admin123',
    },
  });
  expect(res.status(), 'Seeded admin login must succeed').toBe(200);
  const body = await res.json();
  cachedAdminSession = {
    accessToken: body.data.accessToken,
    user: body.data.user,
  };
  return cachedAdminSession;
}

export async function authenticateAdminSession(page: Page, request: APIRequestContext) {
  const session = await getRealAdminSession(request);
  await page.addInitScript(({ accessToken, user }) => {
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('user', JSON.stringify(user));
  }, session);
  return session;
}

export interface ErrorMonitor {
  consoleErrors: string[];
  pageErrors: string[];
  failedApiCalls: string[];
  assertClean: () => void;
}

export function attachRuntimeMonitor(
  page: Page,
  options: { allowedHttpStatuses?: number[]; allowedConsoleSubstrings?: string[] } = {}
): ErrorMonitor {
  const allowedStatuses = options.allowedHttpStatuses ?? [];
  const allowedConsoleSubstrings = options.allowedConsoleSubstrings ?? [];

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const failedApiCalls: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const text = msg.text();
      const isIgnored = allowedConsoleSubstrings.some((sub) => text.includes(sub));
      if (!isIgnored) {
        consoleErrors.push(text);
      }
    }
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  page.on('response', (res) => {
    const url = res.url();
    const status = res.status();
    if (url.includes('/api/v1/') && status >= 400 && !allowedStatuses.includes(status)) {
      failedApiCalls.push(`${status} ${res.request().method()} ${url}`);
    }
  });

  return {
    consoleErrors,
    pageErrors,
    failedApiCalls,
    assertClean: () => {
      expect(pageErrors, `Uncaught page errors: ${pageErrors.join(' | ')}`).toEqual([]);
      expect(failedApiCalls, `Unexpected failed API calls: ${failedApiCalls.join(' | ')}`).toEqual([]);
      expect(consoleErrors, `Console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
    },
  };
}
