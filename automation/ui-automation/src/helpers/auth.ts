
import { expect, Page } from '@playwright/test';

type UserRole = 'member' | 'admin';

export async function loginAs(page: Page, role: UserRole) {
  const email =
    role === 'admin'
      ? process.env.FITTRACK_ADMIN_EMAIL
      : process.env.FITTRACK_MEMBER_EMAIL;

  const password =
    role === 'admin'
      ? process.env.FITTRACK_ADMIN_PASSWORD
      : process.env.FITTRACK_MEMBER_PASSWORD;

  if (!email || !password) {
    throw new Error(`Missing ${role} credentials in automation/.env`);
  }

  await page.goto('/login');

  await page.getByLabel(/email/i).fill(email);

  // Target the password input, not the Show Password button.
  await page.locator('#password').fill(password);

  await page
    .getByRole('button', { name: /sign in|log in|login/i })
    .click();

  await expect(page).not.toHaveURL(/\/login/);
}

export async function openDashboardPage(
  page: Page,
  linkName: RegExp,
) {
  const link = page.getByRole('link', { name: linkName }).first();

  await expect(link).toBeVisible();
  await link.click();
}
