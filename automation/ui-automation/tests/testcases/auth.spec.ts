
import dotenv from 'dotenv'
import { test, expect } from '@playwright/test'

dotenv.config()

const memberEmail = process.env.FITTRACK_MEMBER_EMAIL
const memberPassword = process.env.FITTRACK_MEMBER_PASSWORD

test.describe('FitTrack Authentication Tests', () => {
  test('TC_UI_007 - Registered member should login successfully', async ({
    page,
  }) => {
    test.skip(
      !memberEmail || !memberPassword,
      'Member credentials are missing from the local .env file.'
    )

    test.setTimeout(60000)

    // Open the application.
    await page.goto('/')

    // Wait until the application redirects to login.
    await page.waitForURL(/\/login$/, { timeout: 30000 })

    // Verify login page.
    await expect(
      page.getByRole('heading', {
        name: 'Sign in to your account',
      })
    ).toBeVisible()

    // Enter member credentials.
    await page.getByLabel('Email address').fill(memberEmail!)
    await page.locator('#password').fill(memberPassword!)

    // Capture the login API response.
    const loginResponsePromise = page.waitForResponse(
      (response) =>
        response.url().includes('/api/auth/login') &&
        response.request().method() === 'POST',
      { timeout: 30000 }
    )

    // Submit login form.
    await page.getByRole('button', { name: 'Sign in' }).click()

    const loginResponse = await loginResponsePromise

    // Verify backend authentication.
    expect(loginResponse.status()).toBe(200)

    // Verify successful frontend navigation.
    await expect(page).toHaveURL(/\/dashboard$/, {
      timeout: 30000,
    })

    console.log('MEMBER LOGIN API STATUS:', loginResponse.status())
    console.log('MEMBER LOGIN SUCCESSFUL')
    console.log('DASHBOARD URL:', page.url())
  })
})
