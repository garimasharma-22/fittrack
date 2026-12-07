
import { test, expect, Page } from '@playwright/test';
import { loginAs } from '../../src/helpers/auth';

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

const users = [
  {
    _id: 'member-1',
    name: 'Test Member',
    email: 'member@example.com',
    role: 'MEMBER',
    isActive: true,
  },
];

const workoutPlans = [
  {
    _id: 'plan-1',
    name: 'Beginner Strength',
    difficulty: 'BEGINNER',
    isActive: true,
  },
];

async function mockAssignmentApis(
  page: Page,
  initialData = assignmentData,
) {
  let currentAssignments = [...initialData];

  await page.route('**/api/workout-assignments**', async (route) => {
    const request = route.request();
    const method = request.method();
    const url = new URL(request.url());

    if (method === 'GET') {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          count: currentAssignments.length,
          data: currentAssignments,
        }),
      });
      return;
    }

    if (method === 'POST') {
      const body = request.postDataJSON();

      const newAssignment = {
        _id: `assignment-${currentAssignments.length + 1}`,
        memberId: {
          _id: body.memberId || 'member-1',
          name: 'Test Member',
          email: 'member@example.com',
        },
        workoutPlanId: {
          _id: body.workoutPlanId || 'plan-1',
          name: 'Beginner Strength',
          difficulty: 'BEGINNER',
        },
        startDate: body.startDate || '2026-11-12T00:00:00.000Z',
        endDate: body.endDate || '2026-12-12T00:00:00.000Z',
        status: 'ACTIVE',
        notes: body.notes || '',
      };

      currentAssignments.push(newAssignment);

      await route.fulfill({
        status: 201,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'Workout assigned successfully.',
          data: newAssignment,
        }),
      });
      return;
    }

    if (method === 'PATCH') {
      const body = request.postDataJSON();
      const assignmentId = url.pathname.split('/').pop();

      currentAssignments = currentAssignments.map((assignment) => {
        if (assignment._id !== assignmentId) {
          return assignment;
        }

        return {
          ...assignment,
          ...body,
          status: body.status || assignment.status,
        };
      });

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          message: 'Workout assignment updated successfully.',
          data: currentAssignments.find(
            (assignment) => assignment._id === assignmentId,
          ),
        }),
      });
      return;
    }

    await route.continue();
  });

  await page.route('**/api/users**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        count: users.length,
        data: users,
      }),
    });
  });

  await page.route('**/api/workout-plans**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        success: true,
        count: workoutPlans.length,
        data: workoutPlans,
      }),
    });
  });
}

async function openAssignmentsPage(page: Page) {
  await loginAs(page, 'admin');

  await page.goto('/dashboard');

  const assignmentsLink = page.getByRole('link', {
    name: /workout assignments/i,
  });

  await expect(assignmentsLink).toBeVisible();
  await assignmentsLink.click();

  await expect(page).toHaveURL(/\/workout-assignments\/?$/);

  await expect(
    page.getByRole('heading', {
      name: 'Workout Assignments',
      level: 1,
      exact: true,
    }),
  ).toBeVisible();
}

test.describe('FitTrack Workout Assignments Tests', () => {
  test('TC_UI_064 - Workout Assignments page should load successfully', async ({
    page,
  }) => {
    await mockAssignmentApis(page);
    await openAssignmentsPage(page);

    await expect(
      page.getByRole('heading', {
        name: 'Workout Assignments',
        level: 1,
        exact: true,
      }),
    ).toBeVisible();
  });

  test('TC_UI_065 - Admin should see existing workout assignments', async ({
    page,
  }) => {
    await mockAssignmentApis(page);
    await openAssignmentsPage(page);

    await expect(
      page.getByRole('cell', { name: 'Test Member', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByRole('cell', { name: 'Beginner Strength', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByText('Automated test assignment'),
    ).toBeVisible();
  });

  test('TC_UI_066 - Empty assignments state should be displayed', async ({
    page,
  }) => {
    await mockAssignmentApis(page, []);
    await openAssignmentsPage(page);

    await expect(page.getByText('No assignments found')).toBeVisible();
  });

  test('TC_UI_067 - Admin should see the assignment form', async ({
    page,
  }) => {
    await mockAssignmentApis(page);
    await openAssignmentsPage(page);

    await expect(
      page.getByRole('heading', { name: /assign a workout/i }),
    ).toBeVisible();

    await expect(page.locator('#memberId')).toBeVisible();
    await expect(page.locator('#workoutPlanId')).toBeVisible();
    await expect(page.locator('#startDate')).toBeVisible();
    await expect(page.locator('#endDate')).toBeVisible();
    await expect(page.locator('#notes')).toBeVisible();
  });

  test('TC_UI_068 - Admin should be able to assign a workout', async ({
    page,
  }) => {
    await mockAssignmentApis(page, []);
    await openAssignmentsPage(page);

    await page.locator('#memberId').selectOption('member-1');
    await page.locator('#workoutPlanId').selectOption('plan-1');
    await page.locator('#startDate').fill('2026-11-12');
    await page.locator('#endDate').fill('2026-12-12');
    await page.locator('#notes').fill('New automated assignment');

    await page.getByRole('button', { name: /assign workout/i }).click();

    await expect(page.getByRole('status')).toContainText(
      'Workout assigned successfully.',
    );

    await expect(
      page.getByRole('cell', { name: 'Test Member', exact: true }),
    ).toBeVisible();
  });

  test('TC_UI_069 - Admin should be able to search assignments', async ({
    page,
  }) => {
    await mockAssignmentApis(page);
    await openAssignmentsPage(page);

    await page.locator('#assignmentSearch').fill('Test Member');

    await expect(
      page.getByRole('cell', { name: 'Test Member', exact: true }),
    ).toBeVisible();

    await page.locator('#assignmentSearch').fill('No Matching Member');

    await expect(page.getByText('No assignments found')).toBeVisible();
  });

  test('TC_UI_070 - Admin should be able to filter assignments by status', async ({
    page,
  }) => {
    await mockAssignmentApis(page);
    await openAssignmentsPage(page);

    await page.locator('#statusFilter').selectOption('ACTIVE');

    await expect(
      page.getByRole('cell', { name: 'Test Member', exact: true }),
    ).toBeVisible();

    await page.locator('#statusFilter').selectOption('COMPLETED');

    await expect(page.getByText('No assignments found')).toBeVisible();
  });

  test('TC_UI_071 - Admin should be able to complete an assignment', async ({
    page,
  }) => {
    await mockAssignmentApis(page);
    await openAssignmentsPage(page);

    await page.getByRole('button', { name: /complete/i }).click();

    await expect(page.getByRole('status')).toContainText(
      'Assignment status changed to completed.',
    );

    await page.locator('#statusFilter').selectOption('COMPLETED');

    await expect(
      page.getByRole('cell', { name: 'Test Member', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByText('COMPLETED', { exact: true }),
    ).toBeVisible();
  });

  test('TC_UI_072 - Admin should be able to cancel an assignment', async ({
    page,
  }) => {
    await mockAssignmentApis(page);
    await openAssignmentsPage(page);

    await page.getByRole('button', { name: /cancel/i }).click();

    await expect(page.getByRole('status')).toContainText(
      'Assignment status changed to cancelled.',
    );

    await page.locator('#statusFilter').selectOption('CANCELLED');

    await expect(
      page.getByRole('cell', { name: 'Test Member', exact: true }),
    ).toBeVisible();

    await expect(
      page.getByText('CANCELLED', { exact: true }),
    ).toBeVisible();
  });
});
