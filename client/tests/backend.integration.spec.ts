import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

test('real login, mood save and journal persistence through the browser', async ({ page }) => {
  test.skip(
    !process.env.SORO_LIVE_TEST_FIXTURE,
    'Requires a seeded local integration database and running API',
  );
  const fixture = JSON.parse(readFileSync(process.env.SORO_LIVE_TEST_FIXTURE!, 'utf8')) as {
    email: string;
    password: string;
  };
  // Optional local API override exercises real HTTP and database persistence, without mock responses.
  if (process.env.SORO_LIVE_API_URL) {
    const api = new URL(process.env.SORO_LIVE_API_URL);
    if (!['127.0.0.1', 'localhost'].includes(api.hostname))
      throw new Error('Live tests require a local API');
    await page.route('**/api/**', async (route) => {
      const source = new URL(route.request().url());
      const response = await route.fetch({
        url: `${api.origin}${source.pathname}${source.search}`,
      });
      await route.fulfill({ response });
    });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/login');
  await page.getByLabel('Email address').fill(fixture.email);
  await page.getByLabel('Password', { exact: true }).fill(fixture.password);
  await page.getByRole('button', { name: /sign in/i, exact: true }).click();
  await expect(page).toHaveURL(/\/home$/, { timeout: 20000 });
  await page.getByRole('button', { name: /Happy/ }).click();
  await page.getByLabel('A note (optional)').fill('A real browser check-in');
  const save = page.waitForResponse(
    (response) => response.url().endsWith('/api/moods') && response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Save check-in', exact: true }).click();
  expect((await save).status()).toBe(201);
  await page.keyboard.press('Escape');
  await page.goto('/safespace');
  await page.getByLabel('Your message').fill('A persistent browser reflection');
  await page.getByRole('button', { name: 'Save reflection', exact: true }).click();
  await expect(page.getByText('A persistent browser reflection', { exact: true })).toBeVisible();
  await page.reload();
  await page.getByLabel('Saved conversations').selectOption({ index: 1 });
  await expect(page.getByText('A persistent browser reflection', { exact: true })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  expect(overflow).toBe(false);
});
