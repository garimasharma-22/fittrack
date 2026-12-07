
import { test, expect, Page } from '@playwright/test';
import { loginAs, openDashboardPage } from '../../src/helpers/auth';

const assignmentData = [
  {
    _id: 'assignment-1',
    memberId: {
      _id: 'member-1',
      name: 'Test Member',
      email: 'member@example.com',
    },
    workoutPlanId: {
      _id: 'plan-1',
      name: 'Beginner Strength',
      difficulty: 'BEGINNER',
    },
    startDate: '2026-11-01T00:00:00.000Z',
    endDate: '2026-12-01T00:00:00.000Z',
    status: 'ACTIVE',
    notes: 'Automated test assignment',
  },
];

async function mockAssignmentApis(
  page: Page,
  data = assignmentData,
) {
  let currentAssignments = JSON.parse(JSON.stringify(data));

  await page.route('**/api/workout-assignments**', async route => {
    const request = route.request();
    const method = request.method();

    if (method === 'POST') {
      const payload = request.postDataJSON();

      currentAssignments.push({
        _id: 'assignment-2',
        memberId: {
          _id: payload.memberId,
          name: 'Test Member',
          email: 'member@example.com',
        },
        workoutPlanId: {
          _id: payload.workoutPlanId,
          name: 'Beginner Strength',
          difficulty: 'BEGINNER',
        },
        startDate: payload.startDate,
        endDate: payload.endDate,
        status: 'ACTIVE',
        notes: payload.notes,
      });

      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'Workout assigned successfully',
          data: { _id: 'assignment-2' },
        }),
      });
      return;
    }

    if (method === 'PATCH') {
      const payload = request.postDataJSON();
      const url = new URL(request.url());
      const assignmentId = url.pathname.split('/').pop();

      currentAssignments = currentAssignments.map((assignment: {
        _id: string;
        status: string;
        endDate?: string;
        notes?: string;
      }) =>
        assignment._id === assignmentId
          ? { ...assignment, ...payload }
          : assignment,
      );

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'Assignment updated successfully',
          data: { _id: assignmentId },
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        count: currentAssignments.length,
        data: currentAssignments,
      }),
    });
  });

  await page.route('**/api/users**', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: [
          {
            _id: 'member-1',
            name: 'Test Member',
            email: 'member@example.com',
            role: 'MEMBER',
            isActive: true,
          },
        ],
      }),
    });
  });

  await page.route('**/api/workout-plans**', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        data: [
          {
            _id: 'plan-1',
            name: 'Beginner Strength',
            difficulty: 'BEGINNER',
            isActive: true,
            exercises: [],
          },
        ],
      }),
    });
  });
}

test.describe('FitTrack Workout Assignments Tests', () => {
  test('TC_UI_064 - Workout Assignments page should load successfully', async ({ page }) => {
    await loginAs(page, 'admin');
    await mockAssignmentApis(page);

    await openDashboardPage(page, /workout assignments/i);

    await expect(
      page.getByRole('heading', { name: /workout assignments/i }),
    ).toBeVisible();
  });

  test('TC_UI_065 - Admin should see existing assignments', async ({ page }) => {
    await loginAs(page, 'admin');
    await mockAssignmentApis(page);

    await openDashboardPage(page, /workout assignments/i);

    await expect(
      page.getByRole('cell', { name: 'Test Member', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByRole('cell', { name: 'Beginner Strength', exact: true }),
    ).toBeVisible();
  });

  test('TC_UI_066 - Admin should see empty assignments state', async ({ page }) => {
    await loginAs(page, 'admin');
    await mockAssignmentApis(page, []);

    await openDashboardPage(page, /workout assignments/i);

    await expect(
      page.getByText(/no assignments found/i),
    ).toBeVisible();
  });

  test('TC_UI_067 - Admin should see assignment form', async ({ page }) => {
    await loginAs(page, 'admin');
    await mockAssignmentApis(page);

    await openDashboardPage(page, /workout assignments/i);

    await expect(page.locator('#memberId')).toBeVisible();
    await expect(page.locator('#workoutPlanId')).toBeVisible();
    await expect(page.locator('#startDate')).toBeVisible();
    await expect(page.locator('#endDate')).toBeVisible();
  });

  test('TC_UI_068 - Admin should assign a workout to a member', async ({ page }) => {
    await loginAs(page, 'admin');
    await mockAssignmentApis(page, []);

    await openDashboardPage(page, /workout assignments/i);

    await page.locator('#memberId').selectOption('member-1');
    await page.locator('#workoutPlanId').selectOption('plan-1');
    await page.locator('#startDate').fill('2026-11-12');
    await page.locator('#endDate').fill('2026-12-12');
    await page.locator('#notes').fill('Automated assignment test');

    await page.getByRole('button', { name: /assign workout/i }).click();

    await expect(page.getByRole('status')).toContainText(
      'Workout assigned successfully.',
    );
  });

  test('TC_UI_069 - Admin should search assignments', async ({ page }) => {
    await loginAs(page, 'admin');
    await mockAssignmentApis(page);

    await openDashboardPage(page, /workout assignments/i);

    await page.locator('#assignmentSearch').fill('Test Member');

    await expect(
      page.getByRole('cell', { name: 'Test Member', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByText('Showing 1 of 1 assignments'),
    ).toBeVisible();
  });

  test('TC_UI_070 - Admin should filter assignments by status', async ({ page }) => {
    await loginAs(page, 'admin');
    await mockAssignmentApis(page);

    await openDashboardPage(page, /workout assignments/i);

    await page.locator('#statusFilter').selectOption('ACTIVE');

    await expect(
      page.getByRole('cell', { name: 'Beginner Strength', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByText('Showing 1 of 1 assignments'),
    ).toBeVisible();
  });

  test('TC_UI_071 - Admin should complete an assignment', async ({ page }) => {
    await loginAs(page, 'admin');
    await mockAssignmentApis(page);

    await openDashboardPage(page, /workout assignments/i);

    await page.getByRole('button', { name: 'Complete' }).click();

    await expect(page.getByRole('status')).toContainText(
      'Assignment status changed to completed.',
    );

    await expect(
      page.getByText('COMPLETED', { exact: true }),
    ).toBeVisible();
  });

  test('TC_UI_072 - Admin should cancel an assignment', async ({ page }) => {
    await loginAs(page, 'admin');
    await mockAssignmentApis(page);

    await openDashboardPage(page, /workout assignments/i);

    await page.getByRole('button', { name: 'Cancel', exact: true }).click();

    await expect(page.getByRole('status')).toContainText(
      'Assignment status changed to cancelled.',
    );

    await expect(
      page.getByText('CANCELLED', { exact: true }),
    ).toBeVisible();
  });
});
