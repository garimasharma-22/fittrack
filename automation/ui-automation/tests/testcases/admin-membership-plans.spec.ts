
import dotenv from 'dotenv'
import { test, expect, type Page } from '@playwright/test'

dotenv.config()

const adminEmail = process.env.FITTRACK_ADMIN_EMAIL
const adminPassword = process.env.FITTRACK_ADMIN_PASSWORD

async function openAdminMembershipPlans(page: Page) {
  test.skip(
    !adminEmail || !adminPassword,
    'Admin credentials are missing from the local .env file.'
  )

  await page.goto('/')
  await page.waitForURL(/\/login$/, { timeout: 30000 })

  await page.getByLabel('Email address').fill(adminEmail!)
  await page.locator('#password').fill(adminPassword!)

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

test.describe('FitTrack Admin Membership Plans Tests', () => {
  test.beforeEach(async ({ page }) => {
    await openAdminMembershipPlans(page)
  })

  test('TC_UI_028 - Admin Membership Plans page should load successfully', async ({
    page,
  }) => {
    await expect(
      page.getByRole('heading', { name: 'Membership Plans' })
    ).toBeVisible()

    await expect(page.getByText('Admin access')).toBeVisible()

    await expect(
      page.getByRole('button', { name: 'Create Plan' })
    ).toBeVisible()

    await expect(
      page.getByRole('button', { name: 'Refresh' })
    ).toBeVisible()
  })

  test('TC_UI_029 - Admin should open Create Plan form', async ({ page }) => {
    await page.getByRole('button', { name: 'Create Plan' }).first().click()

    await expect(
      page.getByRole('heading', { name: 'Create Membership Plan' })
    ).toBeVisible()

    await expect(
      page.locator('form').getByRole('button', {
        name: 'Create Plan',
        exact: true,
      })
    ).toBeVisible()
  })

  test('TC_UI_030 - Create Plan form should display all required fields', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Create Plan' }).click()

    await expect(page.getByLabel('Plan name')).toBeVisible()
    await expect(page.getByLabel('Duration (days)')).toHaveValue('30')
    await expect(page.getByLabel('Description')).toBeVisible()
    await expect(page.getByLabel(/Price/)).toBeVisible()

    await expect(
      page.getByRole('button', { name: 'Cancel' })
    ).toBeVisible()
  })

  test('TC_UI_031 - Admin should close Create Plan form using Cancel', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Create Plan' }).click()

    await expect(
      page.getByRole('heading', { name: 'Create Membership Plan' })
    ).toBeVisible()

    await page.getByRole('button', { name: 'Cancel' }).click()

    await expect(
      page.getByRole('heading', { name: 'Create Membership Plan' })
    ).toBeHidden()
  })

  test('TC_UI_032 - Create Plan form should enforce required fields', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Create Plan' }).click()

    const form = page.locator('form')

    const validity = await form.evaluate((element) => {
      const planForm = element as HTMLFormElement

      return {
        valid: planForm.checkValidity(),
        nameMissing: (
          planForm.querySelector('input[required]') as HTMLInputElement
        ).validity.valueMissing,
        descriptionMissing: (
          planForm.querySelector('textarea') as HTMLTextAreaElement
        ).validity.valueMissing,
      }
    })

    expect(validity.valid).toBe(false)
    expect(validity.nameMissing).toBe(true)
    expect(validity.descriptionMissing).toBe(true)
  })

  test('TC_UI_033 - Plan form should reject duration below one day', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Create Plan' }).click()

    const duration = page.getByLabel('Duration (days)')

    await duration.fill('0')

    const validity = await duration.evaluate(
      (element) => (element as HTMLInputElement).validity.rangeUnderflow
    )

    expect(validity).toBe(true)
  })

  test('TC_UI_034 - Plan form should reject negative price', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Create Plan' }).click()

    const price = page.getByLabel(/Price/)

    await price.fill('-1')

    const validity = await price.evaluate(
      (element) => (element as HTMLInputElement).validity.rangeUnderflow
    )

    expect(validity).toBe(true)
  })

  test('TC_UI_035 - Plan form should reject decimal duration', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Create Plan' }).click()

    const duration = page.getByLabel('Duration (days)')

    await duration.fill('2.5')

    const validity = await duration.evaluate(
      (element) => (element as HTMLInputElement).validity.stepMismatch
    )

    expect(validity).toBe(true)
  })

  test('TC_UI_036 - Admin should see Edit and Deactivate controls for existing plans', async ({
    page,
  }) => {
    const planCards = page.locator('article')
    const count = await planCards.count()

    test.skip(count === 0, 'No active membership plans exist to inspect.')

    for (let i = 0; i < count; i++) {
      const card = planCards.nth(i)

      await expect(
        card.getByRole('button', { name: 'Edit' })
      ).toBeVisible()

      await expect(
        card.getByRole('button', { name: 'Deactivate' })
      ).toBeVisible()
    }
  })

  test('TC_UI_037 - Admin should open Edit form with existing plan details', async ({
    page,
  }) => {
    const planCards = page.locator('article')
    const count = await planCards.count()

    test.skip(count === 0, 'No active membership plans exist to edit.')

    const firstCard = planCards.first()
    const planName = (await firstCard.locator('h2').innerText()).trim()

    await firstCard.getByRole('button', { name: 'Edit' }).click()

    await expect(
      page.getByRole('heading', { name: 'Edit Membership Plan' })
    ).toBeVisible()

    await expect(page.getByLabel('Plan name')).toHaveValue(planName)

    await expect(
      page.getByRole('button', { name: 'Save Changes' })
    ).toBeVisible()
  })
})
