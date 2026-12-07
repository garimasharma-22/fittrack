
import { test, expect, Page } from '@playwright/test';
import { loginAs, openDashboardPage } from '../../src/helpers/auth';

const assignments = [
  {
    _id: 'assignment-1',
    status: 'ACTIVE',
    startDate: '2026-11-01T00:00:00.000Z',
    endDate: '2026-12-01T00:00:00.000Z',
    workoutPlanId: {
      _id: 'plan-1',
      name: 'Beginner Strength',
      difficulty: 'BEGINNER',
      exercises: [
        {
          name: 'Push Ups',
          description: 'Standard push ups',
          sets: 3,
          repetitions: 12,
          durationMinutes: 0,
          restSeconds: 30,
        },
      ],
    },
  },
];

async function mockWorkoutApis(
  page: Page,
  assignmentData = assignments,
) {
  await page.route('**/api/workout-assignments**', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        count: assignmentData.length,
        data: assignmentData,
      }),
    });
  });

  await page.route('**/api/workout-progress**', async route => {
    if (route.request().method() === 'POST') {
      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'Workout progress saved successfully',
          data: { _id: 'progress-1' },
        }),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        count: 0,
        data: [],
      }),
    });
  });
}

test.describe('FitTrack My Workouts Tests', () => {
  test('TC_UI_051 - My Workouts page should load successfully', async ({ page }) => {
    await loginAs(page, 'member');
    await mockWorkoutApis(page);

    await openDashboardPage(page, /my workouts/i);

    await expect(
      page.getByRole('heading', { name: /my workouts/i }),
    ).toBeVisible();
  });

  test('TC_UI_052 - Member should see assigned workout', async ({ page }) => {
    await loginAs(page, 'member');
    await mockWorkoutApis(page);

    await openDashboardPage(page, /my workouts/i);

    await expect(
      page.getByText('Beginner Strength', { exact: true }),
    ).toBeVisible();

    await expect(
      page.getByRole('heading', { name: 'Push Ups', exact: true }),
    ).toBeVisible();
  });

  test('TC_UI_053 - Member should see empty assignment state', async ({ page }) => {
    await loginAs(page, 'member');
    await mockWorkoutApis(page, []);

    await openDashboardPage(page, /my workouts/i);

    await expect(
      page.getByText(/no workouts assigned yet/i),
    ).toBeVisible();
  });

  test('TC_UI_054 - Member should see workout history empty state', async ({ page }) => {
    await loginAs(page, 'member');
    await mockWorkoutApis(page);

    await openDashboardPage(page, /my workouts/i);

    await expect(
      page.getByText(/no workout sessions recorded/i),
    ).toBeVisible();
  });

  test('TC_UI_055 - Member should record a completed workout', async ({ page }) => {
    await loginAs(page, 'member');
    await mockWorkoutApis(page);

    await openDashboardPage(page, /my workouts/i);

    // Select the exercise using its actual name attribute.
    await page.locator('input[name="completed-0"]').check();

    // Default sets and repetitions are already populated by the page.
    await expect(
      page.locator('input[name="sets-0"]'),
    ).toHaveValue('3');

    await expect(
      page.locator('input[name="repetitions-0"]'),
    ).toHaveValue('12');

    await page
      .getByRole('button', { name: /save completed workout/i })
      .click();

    // Assert the actual success message rendered by MyWorkouts.tsx.
    await expect(
      page.getByRole('status'),
    ).toContainText(
      'Your workout for "Beginner Strength" was saved successfully.',
    );
  });

  test('TC_UI_056 - Refresh button should reload workout data', async ({ page }) => {
    await loginAs(page, 'member');
    await mockWorkoutApis(page);

    await openDashboardPage(page, /my workouts/i);

    await page.getByRole('button', { name: /refresh/i }).click();

    await expect(
      page.getByText('Beginner Strength', { exact: true }),
    ).toBeVisible();
  });
});
