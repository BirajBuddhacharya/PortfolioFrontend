import { test as base } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { PublicNavPage } from '../pages/public-nav.page';

type TestFixtures = {
  publicNavPage: PublicNavPage;
  loginPage: LoginPage;
};

export const test = base.extend<TestFixtures>({
  publicNavPage: async ({ page }, use) => {
    await use(new PublicNavPage(page));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
});

export { expect } from '@playwright/test';
