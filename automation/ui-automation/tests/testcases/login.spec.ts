
import { test, expect } from '@playwright/test';

test.describe('FitTrack Login Page', () => {

  test('TC_UI_001 - Login page should load successfully', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);

    await expect(page.getByRole('heading', {
      name: 'Sign in to your account'
    })).toBeVisible();

    await expect(page.getByLabel('Email address')).toBeVisible();
    await expect(page.locator('#password')).toBeVisible();

    await expect(page.getByRole('button', {
      name: 'Sign in'
    })).toBeVisible();

    await expect(page.getByRole('link', {
      name: 'Create an account'
    })).toBeVisible();
  });


  test('TC_UI_002 - Password visibility toggle should work', async ({ page }) => {
    await page.goto('/');

    const passwordField = page.locator('#password');

    await passwordField.fill('TestPassword123!');

    await expect(passwordField).toHaveAttribute('type', 'password');

    await page.getByRole('button', { name: 'Show password' }).click();

    await expect(passwordField).toHaveAttribute('type', 'text');

    await page.getByRole('button', { name: 'Hide password' }).click();

    await expect(passwordField).toHaveAttribute('type', 'password');
  });


  test('TC_UI_003 - Login form should validate empty fields', async ({ page }) => {
    await page.goto('/');

    const emailField = page.getByLabel('Email address');

    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(emailField).toBeFocused();
    await expect(page).toHaveURL(/\/login$/);
  });


  test('TC_UI_004 - Login should reject invalid email format', async ({ page }) => {
    await page.goto('/');

    const emailField = page.getByLabel('Email address');
    const passwordField = page.locator('#password');

    await emailField.fill('invalid-email');
    await passwordField.fill('TestPassword123!');

    const isInvalid = await emailField.evaluate(
      (element) => !(element as HTMLInputElement).validity.valid
    );

    expect(isInvalid).toBe(true);

    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(emailField).toBeFocused();
  });


  test('TC_UI_005 - Password field should accept input', async ({ page }) => {
    await page.goto('/');

    const passwordField = page.locator('#password');

    await passwordField.fill('TestPassword123!');

    await expect(passwordField).toHaveValue('TestPassword123!');
  });


  test('TC_UI_006 - Invalid credentials should not allow login', async ({ page }) => {
    await page.goto('/');

    await page.getByLabel('Email address').fill('invalid-user@example.com');
    await page.locator('#password').fill('WrongPassword123!');

    await page.getByRole('button', { name: 'Sign in' }).click();

    // Wait for the application to respond to the login attempt.
    await expect(
      page.getByRole('heading', { name: 'Sign in to your account' })
    ).toBeVisible();

    await expect(page).toHaveURL(/\/login$/);

    console.log('TC_UI_006 PASSED');
  });

});
