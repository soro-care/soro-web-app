import { expect, test, type Page } from '@playwright/test';

const user = {
  id: 'test-user',
  name: 'Soro Tester',
  email: 'tester@example.com',
  role: 'USER',
  status: 'Active',
  createdAt: '2025-01-01T00:00:00Z',
  isPeerCounselor: false,
};
async function mockApi(page: Page, role = 'USER') {
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    let body: object = {
      data: [],
      posts: [],
      categories: [],
      pagination: { total: 0, totalPages: 0, page: 1 },
    };
    if (path.endsWith('/auth/me')) body = { data: { ...user, role } };
    if (path.endsWith('/survey/my-survey')) body = { hasSurvey: true, survey: null };
    if (path.endsWith('/availability/check-initialized')) body = { isInitialized: true, count: 7 };
    if (path.endsWith('/wellbeing/preferences'))
      body = {
        cornerName: 'My corner',
        avatarKey: 'sprout',
        memoryEnabled: false,
        reducedMotion: false,
        quietAppearance: false,
      };
    if (path.endsWith('/wellbeing/garden'))
      body = {
        total: 0,
        availableWater: 0,
        stage: 0,
        nextGrowthIn: 5,
        recent: [],
        explanation: 'Participation, without pressure',
      };
    if (
      path.endsWith('/wellbeing/assessments') ||
      path.endsWith('/wellbeing/journals') ||
      path.endsWith('/wellbeing/memory')
    )
      body = { entries: [], pagination: { total: 0 } };
    if (path.endsWith('/wellbeing/catalog'))
      body = { activities: [], scenarios: [], questions: [] };
    if (path.endsWith('/safespace/sessions')) body = { sessions: [], pagination: { total: 0 } };
    if (path.endsWith('/safespace/capabilities'))
      body = { aiEnabled: false, dataDestination: 'No active provider' };
    if (path.endsWith('/wellbeing/training'))
      body = { total: 0, completed: 0, points: 0, stage: 'Curious learner', certificate: null };
    if (path.endsWith('/admin/community/circles') || path.endsWith('/admin/community/comments'))
      body = [];
    if (path.endsWith('/echo/blocks')) body = [];
    await route.fulfill({ status: 200, json: body });
  });
  await page.route('https://www.youtube.com/**', (route) => route.abort());
}
async function signIn(page: Page, role = 'USER') {
  await mockApi(page, role);
  await page.context().addCookies([
    {
      name: 'soro_auth',
      value: '1',
      url: process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000',
    },
  ]);
  await page.addInitScript(() => {
    if (sessionStorage.getItem('test-session-seeded')) return;
    sessionStorage.setItem('test-session-seeded', '1');
    localStorage.setItem('accessToken', 'test-token');
    localStorage.setItem('refreshToken', 'test-refresh');
  });
}
async function fits(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    .toBe(true);
}
test('public pages fit phones, tablets, and desktop screens', async ({ page }) => {
  await mockApi(page);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      '/',
      '/about',
      '/support',
      '/drops',
      '/login',
      '/register',
      '/professional/register',
    ]) {
      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), `${width}px ${path}`).toBe(200);
      await fits(page);
    }
  }
  expect(errors).toEqual([]);
});
test('mobile menu supports Escape and returns keyboard focus', async ({ page }) => {
  await mockApi(page);
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused();
});
test('FAQ, theme, and links remain interactive', async ({ page }) => {
  await mockApi(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const faq = page.getByRole('button', { name: 'What is Sọ̀rọ̀?' });
  await faq.click();
  await expect(faq).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('button', { name: 'Use dark theme' }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.locator('a button')).toHaveCount(0);
});
test('invalid credentials stay on login and show the API error', async ({ page }) => {
  await mockApi(page);
  await page.route('**/api/auth/login', (route) =>
    route.fulfill({ status: 401, json: { message: 'Invalid credentials' } }),
  );
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Email address').fill('tester@example.com');
  await page.getByLabel('Password', { exact: true }).fill('WrongPassword!');
  await page.getByRole('button', { name: /sign in/i, exact: true }).click();
  await expect(page.getByText('Invalid credentials').first()).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
test('protected routes redirect before showing account content', async ({ page }) => {
  await page.goto('/profile', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveURL(/\/login\?redirect=%2Fprofile/);
});

test('a temporary database outage preserves credentials during session verification', async ({
  page,
}) => {
  await signIn(page);
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ status: 503, json: { message: 'Database temporarily unavailable' } }),
  );
  await page.goto('/profile');
  await expect(page).toHaveURL(/\/login\?redirect=%2Fprofile/);
  expect(await page.evaluate(() => localStorage.getItem('accessToken'))).toBe('test-token');
  expect(await page.evaluate(() => localStorage.getItem('refreshToken'))).toBe('test-refresh');
  await page.unroute('**/api/auth/me');
  await page.reload();
  await expect(page).toHaveURL(/\/profile$/);
});

test('a temporary refresh failure preserves credentials and a rejected refresh clears them', async ({
  page,
}) => {
  await signIn(page);
  await page.route('**/api/auth/me', (route) =>
    route.fulfill({ status: 401, json: { message: 'Token expired' } }),
  );
  await page.route('**/api/auth/refresh-token', (route) =>
    route.fulfill({ status: 503, json: { message: 'Database temporarily unavailable' } }),
  );
  await page.goto('/profile');
  await expect(page).toHaveURL(/\/login\?redirect=%2Fprofile/);
  expect(await page.evaluate(() => localStorage.getItem('refreshToken'))).toBe('test-refresh');
  // The fixture seeds only once, so a navigation cannot restore revoked credentials.
  await page.context().clearCookies();
  await page.route('**/api/auth/refresh-token', (route) =>
    route.fulfill({ status: 401, json: { message: 'Refresh token revoked' } }),
  );
  await page.reload();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('refreshToken'))).toBeNull();
});
test('client screens fit at 320px and 1440px', async ({ page }) => {
  await signIn(page);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      '/home',
      '/sessions',
      '/sessions/book',
      '/profile',
      '/safespace',
      '/survey',
    ]) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await fits(page);
    }
  }
  expect(errors).toEqual([]);
});
test('profile persists through API and sign out clears the session', async ({ page }) => {
  await signIn(page);
  await page.goto('/profile', { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Full name').fill('Updated Tester');
  const request = page.waitForRequest(
    (request) => request.url().endsWith('/api/users/update') && request.method() === 'PUT',
  );
  await page.getByRole('button', { name: 'Save changes' }).click();
  expect((await request).postDataJSON()).toMatchObject({ name: 'Updated Tester' });
  await expect(page.getByText('Your profile has been updated.')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out', exact: true }).last().click();
  await expect(page).toHaveURL(/\/login$/);
  expect(await page.evaluate(() => localStorage.getItem('accessToken'))).toBeNull();
});
test('booking submits a real slot and only confirms after API success', async ({ page }) => {
  await signIn(page);
  await page.route('**/api/availability/slots/all*', (route) =>
    route.fulfill({
      json: {
        data: [
          {
            id: 'slot-1',
            startTime: '14:00',
            endTime: '15:00',
            professional: { id: 'pro-1', name: 'Counselor', specialization: 'Peer support' },
          },
        ],
      },
    }),
  );
  await page.goto('/sessions/book', { waitUntil: 'domcontentloaded' });
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 2);
  await page
    .getByLabel('Choose a date')
    .fill(
      `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`,
    );
  await page.getByRole('radio', { name: /14:00/ }).check();
  await page.getByLabel('What would you like support with?').fill('Study stress');
  const request = page.waitForRequest(
    (request) => request.url().endsWith('/api/bookings') && request.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Request session', exact: true }).click();
  expect((await request).postDataJSON()).toMatchObject({
    professionalId: 'pro-1',
    startTime: '14:00',
    concern: 'Study stress',
    modality: 'Audio',
  });
  await expect(page.getByText('Your session request is in.')).toBeVisible();
});
test('professional availability survives loading and editing', async ({ page }) => {
  await signIn(page, 'PROFESSIONAL');
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/professional/availability', { waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Availability', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('Monday', { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 740 });
  await fits(page);
  expect(errors).toEqual([]);
});

test('mood check-in fits small screens and closes with Escape', async ({ page }) => {
  await signIn(page);
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/home', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Happy/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Your mood check-in' });
  await expect(sheet).toBeVisible();
  await fits(page);
  await sheet.getByLabel('A note (optional)').fill('Taking a quiet moment today.');
  await expect(
    sheet.getByText(
      'Your note is encrypted in storage. Check-ins do not produce a clinical score.',
    ),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).not.toBeVisible();
});

test('PSN uses string IDs, restores progress, and keeps failed reflections', async ({ page }) => {
  await signIn(page);
  const moduleId = 'module-uuid-123';
  await page.route(`**/api/psn/my-modules/${moduleId}`, (route) =>
    route.fulfill({
      json: {
        module: {
          id: moduleId,
          title: 'Active listening',
          order: 2,
          weekNumber: 1,
          content: 'Listen carefully and give the speaker time to finish.',
          videoUrl: 'https://example.com/lesson',
        },
        progress: { videoWatched: true, preAssessment: { essayAnswers: [] }, completed: false },
      },
    }),
  );
  await page.route(`**/api/psn/modules/${moduleId}/assessment`, (route) =>
    route.fulfill({ status: 503, json: { message: 'Service unavailable' } }),
  );
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(`/psn/modules/${moduleId}`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Active listening' })).toBeVisible();
  await expect(page.getByText('Your opening reflection is saved.')).toBeVisible();
  await fits(page);
  const reflection = page.getByLabel(
    'What did you learn, and how could you apply it in a peer support conversation?',
  );
  await reflection.fill('I can give people time and listen without interrupting.');
  const request = page.waitForRequest(
    (request) =>
      request.url().endsWith(`/psn/modules/${moduleId}/assessment`) && request.method() === 'POST',
  );
  await page.getByRole('button', { name: 'Save reflection' }).click();
  expect((await request).postDataJSON()).toMatchObject({
    isPreAssessment: false,
    essayAnswers: [
      {
        questionId: 'post-reflection',
        answer: 'I can give people time and listen without interrupting.',
      },
    ],
  });
  await expect(page.getByRole('alert').filter({ hasText: 'We couldn’t save' })).toBeVisible();
  await expect(reflection).toHaveValue('I can give people time and listen without interrupting.');
});

test('unavailable PSN modules show an error instead of sample lessons', async ({ page }) => {
  await signIn(page);
  await page.route('**/api/psn/my-modules/locked-module', (route) =>
    route.fulfill({ status: 403, json: { message: 'Module is not yet unlocked' } }),
  );
  await page.goto('/psn/modules/locked-module', { waitUntil: 'domcontentloaded' });
  await expect(
    page.getByRole('heading', { name: 'This module isn’t available right now.' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save reflection' })).toHaveCount(0);
});

test('session details use the existing appointment and expose a real room link', async ({
  page,
}) => {
  await signIn(page);
  const booking = {
    id: 'booking-details',
    date: '2026-11-12T00:00:00.000Z',
    startTime: '10:00',
    endTime: '11:00',
    modality: 'Video',
    concern: 'A quiet conversation',
    status: 'Confirmed',
    meetingLink: 'https://meet.jit.si/soro-test',
    professional: { name: 'Counselor', isPeerCounselor: false },
  };
  await page.route('**/api/bookings?**', (route) =>
    route.fulfill({ json: { data: [booking], pagination: { total: 1, totalPages: 1, page: 1 } } }),
  );
  await page.route('**/api/bookings/booking-details', (route) =>
    route.fulfill({ json: { data: booking } }),
  );
  await page.goto('/sessions');
  await page.getByRole('button', { name: 'Next Up', exact: true }).click();
  await page.getByRole('button', { name: 'Session actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'View Details' }).click();
  await expect(page.getByRole('dialog', { name: 'Session details' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Open session room' })).toHaveAttribute(
    'href',
    booking.meetingLink,
  );
});

test('time changes remain open on failure and send the client’s explicit response', async ({
  page,
}) => {
  await signIn(page);
  let status = 'Rescheduled';
  let failOnce = true;
  const booking = () => ({
    id: 'time-change',
    date: '2026-11-12T00:00:00.000Z',
    startTime: '10:00',
    endTime: '11:00',
    modality: 'Video',
    concern: 'A quiet conversation',
    status,
    professional: { name: 'Counselor', isPeerCounselor: false },
  });
  await page.route('**/api/bookings?**', (route) => {
    const filter = new URL(route.request().url()).searchParams.get('status');
    return route.fulfill({
      json: {
        data: filter === status ? [booking()] : [],
        pagination: { total: 1, totalPages: 1, page: 1 },
      },
    });
  });
  await page.route('**/api/bookings/time-change', (route) =>
    route.fulfill({ json: { data: booking() } }),
  );
  await page.route('**/api/bookings/time-change/confirm-reschedule', (route) => {
    const { accept } = route.request().postDataJSON() as { accept: boolean };
    expect(typeof accept).toBe('boolean');
    if (failOnce) {
      failOnce = false;
      return route.fulfill({ status: 503, json: { message: 'Temporarily unavailable' } });
    }
    status = accept ? 'Confirmed' : 'Cancelled';
    return route.fulfill({ json: { bookingStatus: status } });
  });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/sessions');
  const open = async () => {
    await page.getByRole('button', { name: 'Changes', exact: true }).click();
    await page.getByRole('button', { name: 'Session actions', exact: true }).click();
    await page.getByRole('menuitem', { name: 'View Details' }).click();
  };
  await open();
  await page.getByRole('button', { name: 'Accept new time', exact: true }).click();
  await expect(
    page.getByText('Your response could not be saved. Please try again.', { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Session details' })).toBeVisible();
  await page.getByRole('button', { name: 'Accept new time', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(status).toBe('Confirmed');
  status = 'Rescheduled';
  await page.reload();
  await open();
  await page.getByRole('button', { name: 'Decline and cancel', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(status).toBe('Cancelled');
  await fits(page);
});
