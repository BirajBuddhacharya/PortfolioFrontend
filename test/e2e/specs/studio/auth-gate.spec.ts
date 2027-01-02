import { test, expect } from '../../fixtures/test';
import {
  ADMIN_LOGIN,
  ADMIN_ROOT,
  REFRESH_COOKIE,
  TOKEN_COOKIE,
  makeTestJwt,
} from '../../utils/auth';

test.describe('Studio auth middleware gate', () => {
  test('redirects unauthenticated root request to login', async ({ page, loginPage }) => {
    await page.goto(ADMIN_ROOT);
    await expect(page).toHaveURL(new RegExp(`${ADMIN_LOGIN}$`));
    await expect(loginPage.heading).toBeVisible();
    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.submitButton).toBeVisible();
  });

  test('redirects unauthenticated nested route to login with safe next param', async ({
    page,
    loginPage,
  }) => {
    await page.goto(`${ADMIN_ROOT}/blogs`);
    const url = new URL(page.url());
    expect(url.pathname).toBe(ADMIN_LOGIN);
    expect(url.searchParams.get('next')).toBe(`${ADMIN_ROOT}/blogs`);
    await expect(loginPage.heading).toBeVisible();
  });

  test('redirects when both access and refresh cookies are expired', async ({
    context,
    page,
    baseURL,
    loginPage,
  }) => {
    const expired = makeTestJwt(-60);
    await context.addCookies([
      { name: TOKEN_COOKIE, value: expired, url: baseURL! },
      { name: REFRESH_COOKIE, value: expired, url: baseURL! },
    ]);

    await page.goto(ADMIN_ROOT);
    await expect(page).toHaveURL(new RegExp(`${ADMIN_LOGIN}$`));
    await expect(loginPage.heading).toBeVisible();
  });

  test('allows request through middleware when access token is unexpired', async ({ request }) => {
    const valid = makeTestJwt(600);
    const response = await request.get(ADMIN_ROOT, {
      maxRedirects: 0,
      headers: {
        cookie: `${TOKEN_COOKIE}=${valid}`,
      },
    });

    expect(response.status()).toBe(200);
    const html = await response.text();
    expect(html).not.toContain('Admin sign in');
  });

  test('allows request through middleware when access token is expired but refresh token is valid', async ({
    request,
  }) => {
    const response = await request.get(ADMIN_ROOT, {
      maxRedirects: 0,
      headers: {
        cookie: `${TOKEN_COOKIE}=${makeTestJwt(-60)}; ${REFRESH_COOKIE}=${makeTestJwt(600)}`,
      },
    });

    expect(response.status()).toBe(200);
  });
});
