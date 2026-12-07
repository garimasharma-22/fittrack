
import { test, expect, type Page } from '@playwright/test'

// Open registration through the application's normal navigation.
async function openRegistrationPage(page: Page) {
  await page.goto('/')

  await page.waitForURL(/\/login$/, { timeout: 30000 })

  await page.getByRole('link', { name: 'Create an account' }).click()

  await page.waitForURL(/\/register$/, { timeout: 15000 })

  await expect(
    page.getByRole('heading', { name: 'Create your account' })
  ).toBeVisible()
}

test.describe('FitTrack Registration Tests', () => {
  test.beforeEach(async ({ page }) => {
    await openRegistrationPage(page)
  })

  test('TC_UI_008 - Registration page should load successfully', async ({
    page,
  }) => {
    await expect(page.getByLabel('Full name')).toBeVisible()
    await expect(page.getByLabel('Phone number')).toBeVisible()
    await expect(page.getByLabel('Email address')).toBeVisible()
    await expect(page.getByLabel('Password')).toBeVisible()

    await expect(
      page.getByRole('button', { name: 'Create member account' })
    ).toBeVisible()

    await expect(page.getByText('Profile picture')).toBeVisible()
  })

  test('TC_UI_009 - Registration form should validate required fields', async ({
    page,
  }) => {
    const form = page.locator('form')

    const validity = await form.evaluate((element) => {
      const registrationForm = element as HTMLFormElement

      return {
        valid: registrationForm.checkValidity(),
        nameMissing: (
          registrationForm.querySelector('#name') as HTMLInputElement
        ).validity.valueMissing,
        phoneMissing: (
          registrationForm.querySelector('#phone') as HTMLInputElement
        ).validity.valueMissing,
        emailMissing: (
          registrationForm.querySelector('#register-email') as HTMLInputElement
        ).validity.valueMissing,
        passwordMissing: (
          registrationForm.querySelector('#register-password') as HTMLInputElement
        ).validity.valueMissing,
        imageMissing: (
          registrationForm.querySelector('input[type="file"]') as HTMLInputElement
        ).validity.valueMissing,
      }
    })

    expect(validity.valid).toBe(false)
    expect(validity.nameMissing).toBe(true)
    expect(validity.phoneMissing).toBe(true)
    expect(validity.emailMissing).toBe(true)
    expect(validity.passwordMissing).toBe(true)
    expect(validity.imageMissing).toBe(true)
  })

  test('TC_UI_010 - Registration should reject invalid email format', async ({
    page,
  }) => {
    const email = page.getByLabel('Email address')

    await email.fill('invalid-email')

    const validity = await email.evaluate(
      (element) => (element as HTMLInputElement).validity.typeMismatch
    )

    expect(validity).toBe(true)
  })

  test('TC_UI_011 - Registration should reject invalid phone number', async ({
    page,
  }) => {
    const phone = page.getByLabel('Phone number')

    await phone.fill('12345')

    const validity = await phone.evaluate(
      (element) => (element as HTMLInputElement).validity.patternMismatch
    )

    expect(validity).toBe(true)
  })

  test('TC_UI_012 - Registration should reject passwords shorter than 8 characters', async ({
    page,
  }) => {
    const password = page.getByLabel('Password')

    await password.fill('abc1234')

    const validity = await password.evaluate(
      (element) => (element as HTMLInputElement).validity.tooShort
    )

    expect(validity).toBe(true)
  })

  test('TC_UI_013 - Registration should reject unsupported image formats', async ({
    page,
  }) => {
    const imageInput = page.locator('input[type="file"]')

    await imageInput.setInputFiles({
      name: 'invalid.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('This is not an image'),
    })

    await expect(page.getByRole('alert')).toHaveText(
      'Choose a JPG, PNG, or WebP image.'
    )

    await expect(page.locator('input[type="file"]')).toHaveJSProperty(
      'files.length',
      0
    )
  })

  test('TC_UI_014 - Registration should reject images larger than 5 MB', async ({
    page,
  }) => {
    const imageInput = page.locator('input[type="file"]')

    await imageInput.setInputFiles({
      name: 'large-image.png',
      mimeType: 'image/png',
      buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
    })

    await expect(page.getByRole('alert')).toHaveText(
      'The image must be 5 MB or smaller.'
    )

    await expect(page.locator('input[type="file"]')).toHaveJSProperty(
      'files.length',
      0
    )
  })

  test('TC_UI_015 - Registration should display valid profile image preview', async ({
    page,
  }) => {
    const imageInput = page.locator('input[type="file"]')

    // A valid 1x1 PNG image.
    const imageBuffer = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/lWQAAAAASUVORK5CYII=',
      'base64'
    )

    await imageInput.setInputFiles({
      name: 'test-profile.png',
      mimeType: 'image/png',
      buffer: imageBuffer,
    })

    await expect(page.getByText('test-profile.png')).toBeVisible()

    await expect(
      page.getByRole('img', { name: 'Profile preview' })
    ).toBeVisible()
  })
})
