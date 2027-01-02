import type { Locator, Page } from '@playwright/test';

export class LoginPage {
  readonly page: Page;
  readonly heading: Locator;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly backToSiteLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByText('Admin sign in', { exact: true });
    this.emailInput = page.locator('input[type="email"]');
    this.passwordInput = page.locator('input[type="password"]');
    this.submitButton = page.getByRole('button', { name: 'Sign in' });
    this.backToSiteLink = page.getByRole('link', { name: 'back to site' });
  }
}
