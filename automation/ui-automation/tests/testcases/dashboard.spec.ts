
import dotenv from 'dotenv'
import { test, expect, type Page } from '@playwright/test'

dotenv.config()

const memberEmail = process.env.FITTRACK_MEMBER_EMAIL
const memberPassword = process.env.FITTRACK_MEMBER_PASSWORD

// Log in using the member account before testing the dashboard.
async function loginAsMember(page: Page) {
  await page.goto('/')

  await page.waitForURL(/\/login$/, { timeout: 30000 })

  await page.getByLabel('Email address').fill(memberEmail!)
  await page.locator('#password').fill(memberPassword!)

  const loginResponsePromise = page.waitForResponse(
    (response) =>
      response.url().includes('/api/auth/login') &&
      response.request().method() === 'POST',
    { timeout: 30000 }
  )

  await page.getByRole('button', { name: 'Sign in' }).click()

  const loginResponse = await loginResponsePromise

  expect(loginResponse.status()).toBe(200)

  await expect(page).toHaveURL(/\/dashboard$/, {
    timeout: 30000,
  })
}

test.describe('FitTrack Member Dashboard Tests', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(
      !memberEmail || !memberPassword,
      'Member credentials are missing from the local .env file.'
    )

    test.setTimeout(60000)

    await loginAsMember(page)
  })

  test('TC_UI_016 - Member dashboard should load successfully', async ({
    page,
  }) => {
    await expect(
      page.getByRole('heading', { name: /^Welcome, .+!$/ })
    ).toBeVisible()

    await expect(page.getByText('MEMBER WORKSPACE')).toBeVisible()

    await expect(
      page.getByText('Your fitness journey starts with consistency.')
    ).toBeVisible()

    await expect(page).toHaveURL(/\/dashboard$/)
  })

  test('TC_UI_017 - Dashboard should display member profile information', async ({
    page,
  }) => {
    await expect(page.getByText('MEMBER', { exact: true })).toBeVisible()

    await expect(
      page.getByText(memberEmail!, { exact: true })
    ).toBeVisible()

    await expect(
      page.getByRole('heading', { name: /^Welcome, .+!$/ })
    ).toBeVisible()
  })

  test('TC_UI_018 - Member should see all member navigation cards', async ({
    page,
  }) => {
    await expect(
      page.getByRole('link', { name: /Membership Plans/ })
    ).toBeVisible()

    await expect(
      page.getByRole('link', { name: /My Memberships/ })
    ).toBeVisible()

    await expect(
      page.getByRole('link', { name: /Payments/ })
    ).toBeVisible()

    await expect(
      page.getByRole('link', { name: /My Workouts/ })
    ).toBeVisible()
  })

  test('TC_UI_019 - Member should not see admin-only navigation cards', async ({
    page,
  }) => {
    await expect(
      page.getByRole('link', { name: /Admin Workout Plans/ })
    ).toHaveCount(0)

    await expect(
      page.getByRole('link', { name: /Workout Assignments/ })
    ).toHaveCount(0)

    await expect(
      page.getByRole('link', { name: /Membership Management/ })
    ).toHaveCount(0)
  })

  test('TC_UI_020 - Member should navigate to Membership Plans', async ({
    page,
  }) => {
    await page.getByRole('link', { name: /Membership Plans/ }).click()

    await expect(page).toHaveURL(/\/membership-plans$/)
  })

  test('TC_UI_021 - Member should be able to sign out', async ({ page }) => {
    await page.getByRole('button', { name: 'Sign Out' }).click()

    await expect(page).toHaveURL(/\/login$/, {
      timeout: 30000,
    })
  })
})
