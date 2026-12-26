import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

async function login(page: Page) {
  test.skip(!process.env.SORO_LIVE_TEST_FIXTURE, 'Requires isolated local integration API');
  const fixture = JSON.parse(readFileSync(process.env.SORO_LIVE_TEST_FIXTURE!, 'utf8')) as {
    email: string;
    password: string;
  };
  const api = new URL(process.env.SORO_LIVE_API_URL || 'http://127.0.0.1:5002');
  if (!['localhost', '127.0.0.1'].includes(api.hostname)) throw new Error('Local API required');
  await page.route('**/api/**', async (route) => {
    const source = new URL(route.request().url());
    const response = await route.fetch({ url: `${api.origin}${source.pathname}${source.search}` });
    await route.fulfill({ response });
  });
  await page.goto('/login');
  await page.getByLabel('Email address').fill(fixture.email);
  await page.getByLabel('Password', { exact: true }).fill(fixture.password);
  await page.getByRole('button', { name: /sign in/i, exact: true }).click();
  await expect(page).toHaveURL(/\/home$/, { timeout: 20000 });
}
async function fits(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    .toBe(true);
}

test('personal experience fits mobile and desktop in both calm blue themes', async ({ page }) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await login(page);
  for (const theme of ['light', 'dark']) {
    // Full-document navigation exercises startup on every screen. Respect the real
    // API's per-minute limit between these two unusually dense navigation batches.
    if (theme === 'dark') await new Promise((resolve) => setTimeout(resolve, 61000));
    await page.evaluate((value) => localStorage.setItem('theme', value), theme);
    for (const width of [320, 360, 390, 430, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of [
        '/home',
        '/corner',
        '/safespace',
        '/psn',
        '/echoes',
        '/profile',
        '/tools/breathing',
        '/survey',
      ]) {
        await page.goto(path);
        await expect(page.locator('h1').first()).toBeVisible();
        await expect(page.getByRole('heading', { name: 'Let’s try that again.' })).toHaveCount(0);
        await fits(page);
        if (width < 1024)
          await expect(page.getByRole('navigation', { name: 'Bottom navigation' })).toBeVisible();
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/home');
    await expect(page.getByRole('button', { name: /Happy/ })).toBeVisible();
    await expect(page.locator('html')).toHaveClass(new RegExp(theme));
    await page.screenshot({ path: `test-results/soro-home-${theme}.png`, fullPage: true });
  }
  expect(errors).toEqual([]);
});

test('corner naming, avatars, private journal and guided feedback persist through the API', async ({
  page,
}) => {
  test.setTimeout(90000);
  const suffix = Date.now().toString(36);
  await login(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/corner');
  await page.getByRole('button', { name: 'Name your corner', exact: true }).click();
  await page.getByLabel('What would you like to call your corner?').fill(`Calm ${suffix}`);
  await page.getByRole('button', { name: 'Make it mine', exact: true }).click();
  await expect(page.getByRole('heading', { name: `Calm ${suffix}`, exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: `Calm ${suffix}`, exact: true })).toBeVisible();
  await page.goto('/profile');
  await page.getByRole('button', { name: 'Choose an avatar', exact: true }).click();
  await page.getByRole('button', { name: 'Use cloud avatar', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Use cloud avatar', exact: true })).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: 'Choose an avatar', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Use cloud avatar', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.goto('/safespace?tab=journal');
  await page
    .getByLabel('What was one small thing you appreciated?')
    .fill(`A quiet moment ${suffix}`);
  await page.getByRole('button', { name: 'Save privately', exact: true }).click();
  await expect(page.getByText(`A quiet moment ${suffix}`, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(`A quiet moment ${suffix}`, { exact: true })).toBeVisible();
  await page.goto('/tools/scenario-group-chat');
  await page.getByRole('button', { name: 'Begin', exact: true }).click();
  await page
    .getByRole('button', { name: 'Give it time and do something grounding.', exact: true })
    .click();
  await page.getByRole('button', { name: 'Finish this moment', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Was this helpful?' })).toBeVisible();
  await page.getByRole('button', { name: 'A little', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Feedback saved.' })).toBeVisible();
  // A real timer and real API minimum duration exercise pause/resume and reward completion.
  await page.goto('/tools/breathing');
  await page.getByLabel('Practice length').selectOption('60');
  await page.getByRole('button', { name: 'Begin', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Breathe in gently' })).toBeVisible();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Paused' })).toBeVisible();
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  const finish = page.getByRole('button', { name: 'Finish this moment', exact: true });
  await expect(finish).toBeEnabled({ timeout: 35000 });
  await finish.click();
  await expect(page.getByRole('heading', { name: 'Was this helpful?' })).toBeVisible();
  await page.goto('/corner');
  await page.getByRole('button', { name: 'Garden', exact: true }).click();
  await expect(page.getByRole('button', { name: /Water garden ·/ })).toBeEnabled();
  await page.getByRole('button', { name: /Water garden ·/ }).click();
  await expect(
    page.getByRole('button', { name: 'Water garden · 0 drops', exact: true }),
  ).toBeDisabled();
  await fits(page);
  await page.screenshot({ path: 'test-results/soro-corner-garden.png', fullPage: true });
});
