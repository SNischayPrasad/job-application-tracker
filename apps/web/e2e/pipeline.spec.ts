import { expect, test } from '@playwright/test';

// Requires the API + web running with seeded data (see README › Testing).
test('add app → move stage → complete task', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Explore the demo account' }).click();
  await page.waitForURL('**/dashboard');

  // Add via manual entry
  await page.getByRole('button', { name: 'Add application' }).click();
  await page.getByRole('button', { name: 'Manual entry' }).click();
  const role = `E2E Engineer ${Date.now()}`;
  await page.getByPlaceholder('Software Engineer').fill(role);
  await page.getByPlaceholder('Acme').fill('E2E Corp');
  await page.locator('form').getByRole('button', { name: 'Add application' }).click();

  // Drawer opens on the new application — move stage and add + complete a task
  await expect(page.getByRole('heading', { name: role })).toBeVisible();
  await page.locator('aside select').first().selectOption('OA');
  await expect(page.locator('aside ol').getByText('Online Assessment')).toBeVisible(); // stage timeline entry

  await page.getByPlaceholder('Add a task…').fill('Finish OA');
  await page.locator('aside input[type="datetime-local"]').fill('2030-01-01T10:00');
  await page.locator('aside').getByRole('button', { name: 'Add', exact: true }).click();
  const task = page.locator('aside li', { hasText: 'Finish OA' });
  await expect(task).toBeVisible();
  await task.locator('button').first().click();
  await expect(task.locator('span.line-through')).toBeVisible();

  // Clean up
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Delete application' }).click();
});
