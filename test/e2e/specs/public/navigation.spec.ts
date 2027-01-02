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
    publicNavPage,
  }) => {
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
