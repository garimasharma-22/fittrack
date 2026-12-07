
import dotenv from 'dotenv'
import { test, expect, type Page } from '@playwright/test'

dotenv.config()

const memberEmail = process.env.FITTRACK_MEMBER_EMAIL
const memberPassword = process.env.FITTRACK_MEMBER_PASSWORD

test.describe('FitTrack My Memberships Tests', () => {
  test.describe.configure({ timeout: 60000 })

  test.beforeEach(async ({ page }) => {
    test.skip(
      !memberEmail || !memberPassword,
      'Member credentials are missing from the local .env file.'
    )

    // Capture browser warnings and errors.
    page.on('console', (message) => {
      if (
        message.type() === 'warning' ||
        message.type() === 'error'
      ) {
        console.log('BROWSER MESSAGE:', message.text())
      }
    })

    // Capture uncaught page errors.
    page.on('pageerror', (error) => {
      console.log('BROWSER PAGE ERROR:', error.message)
    })

    // Monitor authentication requests.
    page.on('response', (response) => {
      if (response.url().includes('/api/auth/me')) {
        console.log('AUTH ME STATUS:', response.status())
      }
    })

    page.on('requestfailed', (request) => {
      if (request.url().includes('/api/auth/me')) {
        console.log(
          'AUTH ME FAILED:',
          request.failure()?.errorText
        )
      }
    })

    // Open the application.
    await page.goto('/')
    await page.waitForURL(/\/login$/, { timeout: 30000 })

    // Enter member credentials.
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

    // Confirm successful navigation after login.
    await expect(page).toHaveURL(/\/dashboard$/, {
      timeout: 30000,
    })

    await expect(
      page.getByRole('heading', { name: /Welcome/ })
    ).toBeVisible()
  })

  // Navigate through the Dashboard instead of opening a deep link.
  async function openMembershipsPage(
    page: Page,
    memberships: unknown[] = []
  ) {
    await page.route('**/api/memberships/me', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          count: memberships.length,
          data: memberships,
        }),
      })
    })

    await page.getByRole('link', {
      name: 'My Memberships',
    }).click()

    await expect(page).toHaveURL(/\/my-memberships$/)

    console.log('MY MEMBERSHIPS URL:', page.url())
  }

  // TC_UI_038
  test('TC_UI_038 - My Memberships page should load successfully', async ({
    page,
  }) => {
    await openMembershipsPage(page)

    await expect(
      page.getByRole('heading', { name: 'My Memberships' })
    ).toBeVisible()

    await expect(
      page.getByText('Member access', { exact: true })
    ).toBeVisible()

    await expect(
      page.getByRole('button', { name: 'Refresh' })
    ).toBeVisible()

    await expect(
      page.getByRole('link', { name: 'Browse Plans' })
    ).toBeVisible()
  })

  // TC_UI_039
  test('TC_UI_039 - Empty state should display when member has no memberships', async ({
    page,
  }) => {
    await openMembershipsPage(page, [])

    await expect(
      page.getByRole('heading', { name: 'No memberships yet' })
    ).toBeVisible()

    await expect(
      page.getByText(/You do not have a membership assigned/)
    ).toBeVisible()

    await expect(
      page.getByRole('link', {
        name: 'Explore Membership Plans',
      })
    ).toBeVisible()
  })

  // TC_UI_040
  test('TC_UI_040 - Membership cards should display membership details', async ({
    page,
  }) => {
    const memberships = [
      {
        _id: 'membership-test-001',
        planId: {
          _id: 'plan-test-001',
          name: 'Gold Membership',
          description: 'Full gym access and personal training.',
          durationDays: 90,
          price: 1499,
        },
        startDate: '2026-01-15T00:00:00.000Z',
        expiryDate: '2026-04-15T00:00:00.000Z',
        status: 'ACTIVE',
      },
      {
        _id: 'membership-test-002',
        planId: 'plan-test-002',
        startDate: '2026-02-01T00:00:00.000Z',
        endDate: '2026-03-01T00:00:00.000Z',
        status: 'EXPIRED',
      },
    ]

    await openMembershipsPage(page, memberships)

    await expect(
      page.getByRole('heading', { name: 'Gold Membership' })
    ).toBeVisible()

    await expect(
      page.getByText('Full gym access and personal training.')
    ).toBeVisible()

    await expect(page.getByText('ACTIVE')).toBeVisible()
    await expect(page.getByText(/1,499/)).toBeVisible()

    await expect(page.getByText('Start date').first()).toBeVisible()
    await expect(page.getByText('Expiry date').first()).toBeVisible()

    await expect(
      page.getByRole('heading', { name: 'Membership plan' })
    ).toBeVisible()

    await expect(page.getByText('Price unavailable')).toBeVisible()
    await expect(page.getByText('EXPIRED')).toBeVisible()
  })

  // TC_UI_041
  test('TC_UI_041 - Refresh button should reload memberships', async ({
    page,
  }) => {
    let requestCount = 0

    await page.route('**/api/memberships/me', async (route) => {
      requestCount++

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          count: 0,
          data: [],
        }),
      })
    })

    await page.getByRole('link', {
      name: 'My Memberships',
    }).click()

    await expect(page).toHaveURL(/\/my-memberships$/)

    await expect(
      page.getByRole('heading', { name: 'No memberships yet' })
    ).toBeVisible()

    expect(requestCount).toBe(1)

    await page.getByRole('button', { name: 'Refresh' }).click()

    await expect.poll(() => requestCount).toBe(2)
  })

  // TC_UI_042
  test('TC_UI_042 - Error state should display and Try Again should retry', async ({
    page,
  }) => {
    let requestCount = 0

    await page.route('**/api/memberships/me', async (route) => {
      requestCount++

      if (requestCount === 1) {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({
            success: false,
            message: 'Temporary server error',
          }),
        })
      } else {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            count: 0,
            data: [],
          }),
        })
      }
    })

    await page.getByRole('link', {
      name: 'My Memberships',
    }).click()

    await expect(page).toHaveURL(/\/my-memberships$/)

    await expect(
      page.getByRole('heading', {
        name: 'Unable to load memberships',
      })
    ).toBeVisible()

    await expect(
      page.getByText('Temporary server error')
    ).toBeVisible()

    await page.getByRole('button', { name: 'Try Again' }).click()

    await expect(
      page.getByRole('heading', { name: 'No memberships yet' })
    ).toBeVisible()

    expect(requestCount).toBe(2)
  })

  // TC_UI_043
  test('TC_UI_043 - Browse Plans should navigate to Membership Plans', async ({
    page,
  }) => {
    await openMembershipsPage(page)

    await page.getByRole('link', { name: 'Browse Plans' }).click()

    await expect(page).toHaveURL(/\/membership-plans$/)

    await expect(
      page.getByRole('heading', { name: 'Membership Plans' })
    ).toBeVisible()
  })

  // TC_UI_044
  test('TC_UI_044 - Back to Dashboard should navigate correctly', async ({
    page,
  }) => {
    await openMembershipsPage(page)

    await page.getByRole('link', { name: 'Back to Dashboard' }).click()

    await expect(page).toHaveURL(/\/dashboard$/)

    await expect(
      page.getByRole('heading', { name: /Welcome/ })
    ).toBeVisible()
  })
})
