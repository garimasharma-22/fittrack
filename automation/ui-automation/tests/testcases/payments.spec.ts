
import { test, expect, Page } from '@playwright/test';
import { loginAs, openDashboardPage } from '../../src/helpers/auth';

const payments = [
  {
    _id: 'payment-1',
    amount: 1500,
    paymentMethod: 'UPI',
    paymentDate: '2026-11-10T00:00:00.000Z',
    reference: 'FIT-REF-001',
    notes: 'Monthly membership',
    membershipId: {
      _id: 'membership-1',
      planId: { name: 'Monthly Plan' },
    },
    memberId: {
      _id: 'member-1',
      name: 'Test Member',
      email: 'member@example.com',
    },
  },
];

async function mockPayments(page: Page, data = payments) {
  await page.route('**/api/payments**', async (route) => {
    const request = route.request();

    if (request.method() === 'POST') {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'Payment recorded successfully',
          data: {
            _id: 'payment-new',
            amount: 1500,
            paymentMethod: 'UPI',
            paymentDate: '2026-11-10T00:00:00.000Z',
          },
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        count: data.length,
        data,
      }),
    });
  });
}

test.describe('FitTrack Payments Tests', () => {
  test('TC_UI_045 - Member should view My Payments page', async ({ page }) => {
    await loginAs(page, 'member');
    await mockPayments(page);

    await openDashboardPage(page, /payments/i);

    await expect(
      page.getByRole('heading', { name: /my payments/i }),
    ).toBeVisible();
  });

  test('TC_UI_046 - Member should see payment records', async ({ page }) => {
    await loginAs(page, 'member');
    await mockPayments(page);

    await openDashboardPage(page, /payments/i);

    await expect(
      page.getByText('Payment records', { exact: true }),
    ).toBeVisible();

    await expect(
      page.getByRole('cell', {
        name: '₹1,500.00',
        exact: true,
      }),
    ).toBeVisible();

    await expect(
      page.getByText('FIT-REF-001', { exact: true }),
    ).toBeVisible();
  });

  test('TC_UI_047 - Member should see empty payment state', async ({ page }) => {
    await loginAs(page, 'member');
    await mockPayments(page, []);

    await openDashboardPage(page, /payments/i);

    await expect(
      page.getByText(/no payments found/i),
    ).toBeVisible();
  });

  test('TC_UI_048 - Admin should view Payments Management', async ({ page }) => {
    await loginAs(page, 'admin');
    await mockPayments(page);

    await openDashboardPage(page, /payments/i);

    await expect(
      page.getByRole('heading', { name: /payments management/i }),
    ).toBeVisible();
  });

  test('TC_UI_049 - Admin should see Record a Payment form', async ({ page }) => {
    await loginAs(page, 'admin');
    await mockPayments(page);

    await openDashboardPage(page, /payments/i);

    await expect(
      page.getByRole('heading', {
        name: 'Record a Payment',
        exact: true,
      }),
    ).toBeVisible();

    await expect(
      page.getByLabel(/membership id/i),
    ).toBeVisible();

    await expect(
      page.getByLabel(/amount/i),
    ).toBeVisible();
  });

  test('TC_UI_050 - Admin should record a payment successfully', async ({ page }) => {
    await loginAs(page, 'admin');
    await mockPayments(page, []);

    await openDashboardPage(page, /payments/i);

    await page.getByLabel(/membership id/i).fill('membership-1');
    await page.getByLabel(/amount/i).fill('1500');
    await page.getByLabel(/payment method/i).selectOption('UPI');
    await page.getByLabel(/payment date/i).fill('2026-11-10');

    await page.getByRole('button', {
      name: /record payment/i,
    }).click();

    await expect(
      page.getByRole('status'),
    ).toContainText(/payment recorded successfully/i);
  });
});
