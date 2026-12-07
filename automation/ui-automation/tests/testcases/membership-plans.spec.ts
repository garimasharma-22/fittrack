
import dotenv from 'dotenv'
import { test, expect, type Page } from '@playwright/test'

dotenv.config()

const memberEmail = process.env.FITTRACK_MEMBER_EMAIL
const memberPassword = process.env.FITTRACK_MEMBER_PASSWORD

// Log in as a member and open Membership Plans through dashboard navigation.
async function openMembershipPlans(page: Page) {
  test.skip(
    !memberEmail || !memberPassword,
    'Member credentials are missing from the local .env file.'
  )

  await page.goto('/')
  await page.waitForURL(/\/login$/, { timeout: 30000 })

  await page.getByLabel('Email address').fill(memberEmail!)
  await page.locator('#password').fill(memberPassword!)

  await page.getByRole('button', { name: 'Sign in' }).click()

  await page.waitForURL(/\/dashboard$/, { timeout: 30000 })

  await page.getByRole('link', { name: 'Membership Plans' }).click()

  await expect(
    page.getByRole('heading', { name: 'Membership Plans' })
  ).toBeVisible()

  await expect(
    page.getByText('Loading membership plans...')
  ).toBeHidden({ timeout: 30000 })
}

test.describe('FitTrack Member Membership Plans Tests', () => {
  test.beforeEach(async ({ page }) => {
    await openMembershipPlans(page)
  })

  test('TC_UI_022 - Membership Plans page should load successfully', async ({
    page,
  }) => {
    await expect(
      page.getByRole('heading', { name: 'Membership Plans' })
    ).toBeVisible()

    await expect(
      page.getByText('Explore gym plans, compare prices')
    ).toBeVisible()

    await expect(
      page.getByRole('link', { name: 'Back to Dashboard' })
    ).toBeVisible()
  })

  test('TC_UI_023 - Member should see Member access indicator', async ({
    page,
  }) => {
    await expect(page.getByText('Member access')).toBeVisible()
  })

  test('TC_UI_024 - Member should not see admin plan management controls', async ({
    page,
  }) => {
    await expect(
      page.getByRole('button', { name: 'Create Plan' })
    ).toHaveCount(0)

    await expect(
      page.getByRole('button', { name: 'Create First Plan' })
    ).toHaveCount(0)

    await expect(
      page.getByRole('button', { name: 'Edit' })
    ).toHaveCount(0)

    await expect(
      page.getByRole('button', { name: 'Deactivate' })
    ).toHaveCount(0)
  })

  test('TC_UI_025 - Membership plans should display correctly', async ({
    page,
  }) => {
    const planCards = page.locator('article')
    const planCount = await planCards.count()

    if (planCount === 0) {
      await expect(
        page.getByRole('heading', { name: 'No active plans available' })
      ).toBeVisible()
    } else {
      for (let i = 0; i < planCount; i++) {
        const card = planCards.nth(i)

        await expect(card.getByText('Active')).toBeVisible()
        await expect(card.locator('h2')).toBeVisible()
        await expect(card.getByText(/\d+ days/)).toBeVisible()
        await expect(card.getByText(/Last updated:/)).toBeVisible()
      }
    }
  })

  test('TC_UI_026 - Refresh button should reload membership plans', async ({
    page,
  }) => {
    const refreshResponse = page.waitForResponse(
      (response) =>
        response.url().includes('/api/membership-plans') &&
        response.request().method() === 'GET',
      { timeout: 30000 }
    )

    await page.getByRole('button', { name: 'Refresh' }).click()

    const response = await refreshResponse

    expect(response.status()).toBe(200)

    await expect(
      page.getByText('Loading membership plans...')
    ).toBeHidden({ timeout: 30000 })
  })

  test('TC_UI_027 - Member should return to Dashboard', async ({ page }) => {
    await page.getByRole('link', { name: 'Back to Dashboard' }).click()

    await expect(page).toHaveURL(/\/dashboard$/)

    await expect(
      page.getByRole('heading', { name: /Welcome,/ })
    ).toBeVisible()
  })
})
