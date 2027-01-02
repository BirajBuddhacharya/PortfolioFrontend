import type { Locator, Page } from '@playwright/test';

export class PublicNavPage {
  readonly page: Page;
  readonly nav: Locator;
  readonly homeLink: Locator;
  readonly mobileMenuButton: Locator;

  constructor(page: Page) {
    this.page = page;
    // Scope to the primary navbar (pages like /about also render secondary <nav> landmarks).
    this.nav = page.getByRole('navigation').filter({ has: page.getByRole('link', { name: 'Home' }) });
    this.homeLink = this.nav.getByRole('link', { name: 'Home' });
    this.mobileMenuButton = this.nav.getByRole('button', { name: 'Toggle menu' });
  }

  desktopLink(name: 'About' | 'Projects' | 'Blog' | 'Résumé') {
    return this.nav.getByRole('link', { name, exact: true });
  }

  mobileDrawerLink(name: 'About' | 'Projects' | 'Blog' | 'Résumé') {
    return this.nav.locator('..').getByRole('link', { name, exact: true });
  }

  // Matches the CTA regardless of custom profile.ctaLabel overrides.
  contactLink(scope: Locator = this.nav) {
    return scope.locator('a[href="/contact"]');
  }

  async goto(path = '/') {
    const response = await this.page.goto(path);
    return response;
  }
}
