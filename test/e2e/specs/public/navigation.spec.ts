import { test, expect } from '../../fixtures/test';

const TOP_LEVEL_ROUTES = [
  { label: 'About', path: '/about' },
  { label: 'Projects', path: '/projects' },
  { label: 'Blog', path: '/blog' },
  { label: 'Résumé', path: '/resume' },
] as const;

test.describe('Public navigation and SSR smoke', () => {
  test('renders home without console or page errors and navigates top-level routes', async ({
    page,
    baseURL,
    publicNavPage,
  }) => {
    // Prod API CORS only allows the deployed origin, not 127.0.0.1:3000;
    // relay real responses through Playwright so local/CI runs test real data without CORS noise.
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL;
    if (apiBase && baseURL && new URL(apiBase).origin !== new URL(baseURL).origin) {
      const apiOrigin = new URL(apiBase).origin;
      await page.route(`${apiOrigin}/**`, async (route) => {
        if (route.request().method() === 'OPTIONS') {
          await route.fulfill({
            status: 204,
            headers: {
              'access-control-allow-origin': new URL(baseURL).origin,
              'access-control-allow-methods': 'GET,HEAD,OPTIONS',
              'access-control-allow-headers': '*',
            },
          });
          return;
        }
        const response = await route.fetch();
        await route.fulfill({
          response,
          headers: {
            ...response.headers(),
            'access-control-allow-origin': new URL(baseURL).origin,
          },
        });
      });
    }

    const errors: string[] = [];
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() !== 'error') return;
      const text = msg.text();
      // shortcut: ignore offline/no-backend resource errors and pre-existing report-only CSP warning (next.config.ts:29)
      if (
        text.includes('ERR_INTERNET_DISCONNECTED') ||
        text.includes('ERR_CONNECTION_REFUSED') ||
        text.includes("'upgrade-insecure-requests' is ignored when delivered in a report-only policy")
      ) {
        return;
      }
      errors.push(`console.error: ${text}`);
    });

    const response = await publicNavPage.goto('/');
    expect(response?.status()).toBe(200);
    await expect(publicNavPage.nav).toBeVisible();
    await expect(publicNavPage.homeLink).toBeVisible();

    for (const route of TOP_LEVEL_ROUTES) {
      await publicNavPage.desktopLink(route.label).click();
      await expect(page).toHaveURL(new RegExp(`${route.path}$`));
      await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    }

    await publicNavPage.contactLink().click();
    await expect(page).toHaveURL(/\/contact$/);
    await expect(publicNavPage.contactLink()).toHaveAttribute('aria-current', 'page');

    await publicNavPage.homeLink.click();
    await expect(page).toHaveURL(/\/$/);

    expect(errors).toEqual([]);
  });

  test('opens mobile drawer, navigates to Blog, and closes automatically', async ({
    page,
    publicNavPage,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await publicNavPage.goto('/');

    await publicNavPage.mobileMenuButton.click();
    await expect(publicNavPage.mobileMenuButton).toHaveAttribute('aria-expanded', 'true');

    await publicNavPage.mobileDrawerLink('Blog').click();
    await expect(page).toHaveURL(/\/blog$/);
    await expect(publicNavPage.mobileMenuButton).toHaveAttribute('aria-expanded', 'false');
  });

  test('renders custom 404 view for unknown public routes', async ({ page, publicNavPage }) => {
    const response = await publicNavPage.goto('/does-not-exist-e2e-check');
    expect(response?.status()).toBe(404);
    await expect(page.getByText(/404|not found/i).first()).toBeVisible();
  });
});
