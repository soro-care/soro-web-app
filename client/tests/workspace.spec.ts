import { expect, test, type Page } from '@playwright/test';
const baseURL = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:3000';
async function setup(page: Page, role: string) {
  await page.context().addCookies([{ name: 'soro_auth', value: '1', url: baseURL }]);
  await page.addInitScript(() => localStorage.setItem('accessToken', 'test-token'));
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname;
    let body: object = {
      posts: [],
      categories: [],
      applications: [],
      emails: [],
      tickets: [],
      users: [],
      bookings: [],
      total: 0,
      pagination: { total: 0, pages: 1 },
    };
    if (path.endsWith('/bookings')) body = { data: [], pagination: { total: 0 } };
    if (path.endsWith('/auth/me'))
      body = {
        data: {
          id: 'workspace-user',
          name: 'Soro Editor',
          email: 'editor@example.com',
          role,
          isPeerCounselor: false,
        },
      };
    if (path.endsWith('/survey/my-survey')) body = { hasSurvey: true };
    if (path.endsWith('/availability/check-initialized')) body = { isInitialized: true };
    if (path.endsWith('/admin/dashboard/stats'))
      body = {
        totalUsers: 24,
        activeUsers: 22,
        totalProfessionals: 4,
        totalBookings: 36,
        completedBookings: 20,
        pendingBookings: 3,
        totalEchoStories: 17,
        newUsersThisMonth: 5,
        flaggedContent: 2,
      };
    if (path.endsWith('/admin/analytics/system'))
      body = {
        engagement: { activeUsersLast30Days: 10, bookingsLast30Days: 30, echoesLast30Days: 7 },
        database: { totalRecords: 47, storageBytes: 3000 },
        platformHealth: { uptimeSeconds: 1000 },
      };
    if (path.endsWith('/admin/operations/summary'))
      body = {
        openTickets: 3,
        drafts: 2,
        pendingApplications: 4,
        publishedPosts: 6,
        emailConfigured: false,
        emailFrom: 'noreply@example.com',
        roles: [],
        bookingStatuses: [],
      };
    if (path.endsWith('/admin/moderation/queue'))
      body = { flaggedEchoes: { items: [], count: 0 }, pendingComments: { items: [], count: 0 } };
    if (path.endsWith('/professional/stats'))
      body = {
        totalBookings: 8,
        upcomingBookings: 2,
        pendingRequests: 1,
        completedBookings: 5,
        totalClients: 6,
        weeklyBookings: 2,
      };
    if (path.endsWith('/moods/report'))
      body = {
        days: 30,
        total: 3,
        recordedDays: 2,
        missingDays: 28,
        sleepEntries: 1,
        energyEntries: 2,
        activityFeedback: [],
        interpretation: 'Self-reported observations only; associations do not show causation.',
        distribution: [
          { mood: 'happy', count: 2 },
          { mood: 'sad', count: 1 },
        ],
        recent: [],
        ai: { aiEnabled: false },
      };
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
    await route.fulfill({ json: body });
  });
}
async function fits(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    .toBe(true);
}
test('admin and professional workspaces fit narrow phones and desktop', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const role of ['SUPERADMIN', 'PROFESSIONAL']) {
    await setup(page, role);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of role === 'SUPERADMIN'
        ? [
            '/dashboard',
            '/content',
            '/content/new',
            '/users',
            '/all-bookings',
            '/peer-applications',
            '/support-tickets',
            '/moderation',
            '/analytics',
            '/operations',
            '/community-operations',
          ]
        : ['/professional/overview', '/professional/resources']) {
        await page.goto(path);
        await expect(page.locator('h1')).toBeVisible();
        await fits(page);
      }
    }
    await page.unroute('**/api/**');
  }
  expect(errors).toEqual([]);
});
test('regular admins see editorial work and cannot open oversight pages', async ({ page }) => {
  await setup(page, 'ADMIN');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: 'Soro Drops', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Peer applications', exact: true })).toHaveCount(0);
  await page.goto('/operations');
  await expect(page.getByRole('heading', { name: 'Super admin access required' })).toBeVisible();
});
test('editor creates a private draft and passes the expected API fields', async ({ page }) => {
  await setup(page, 'ADMIN');
  let payload: Record<string, unknown> = {};
  await page.route('**/api/blog/posts', async (route) => {
    payload = route.request().postDataJSON();
    await route.fulfill({ status: 201, json: { post: { id: 'new-drop' } } });
  });
  await page.goto('/content/new');
  await page.getByLabel('Title', { exact: true }).fill('A little room for rest');
  await page.getByLabel('Short introduction').fill('It is okay to pause.');
  await page
    .getByLabel('Story', { exact: true })
    .fill('A small pause can help us reflect on the day. '.repeat(4));
  await page.getByRole('button', { name: 'Save draft', exact: true }).click();
  await expect(page).toHaveURL(/\/content$/);
  expect(payload.published).toBe(false);
  expect(payload.title).toBe('A little room for rest');
});
test('partnership enquiry sends its category and organization', async ({ page }) => {
  let payload: Record<string, unknown> = {};
  await page.route('**/api/users/contact', async (route) => {
    payload = route.request().postDataJSON();
    await route.fulfill({ status: 201, json: { ticketId: 'test-ticket' } });
  });
  await page.goto('/support');
  await page.getByRole('button', { name: 'Partnership', exact: true }).click();
  await page.getByLabel('Your name', { exact: true }).fill('Community Partner');
  await page.getByLabel('Email address', { exact: true }).fill('partner@example.com');
  await page.getByLabel('Organization', { exact: true }).fill('Student Community');
  await page.getByLabel('Your message', { exact: true }).fill('We would like to work with Soro.');
  await page.getByRole('button', { name: 'Send message', exact: true }).click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Your message has been saved' }),
  ).toBeVisible();
  expect(payload).toMatchObject({ purpose: 'partnership', organization: 'Student Community' });
});
test('mood report shows actual counts without implying a diagnosis', async ({ page }) => {
  await setup(page, 'USER');
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/mood-reports');
  await expect(page.getByRole('heading', { name: 'A little perspective' })).toBeVisible();
  await expect(page.getByText('2 check-ins', { exact: true })).toBeVisible();
  await fits(page);
});

test('local cover upload populates the saved Cloudinary URL', async ({ page }) => {
  await setup(page, 'ADMIN');
  let uploaded = false;
  await page.route('**/api/admin/posts/image', async (route) => {
    uploaded = route.request().headers()['content-type'].includes('multipart/form-data');
    await route.fulfill({
      status: 201,
      json: { url: 'https://res.cloudinary.com/test/image/upload/cover.png' },
    });
  });
  await page.goto('/content/new');
  await page
    .getByLabel('Upload cover image', { exact: true })
    .setInputFiles('public/community.png');
  await expect(page.getByLabel('Cover image URL')).toHaveValue(
    'https://res.cloudinary.com/test/image/upload/cover.png',
  );
  expect(uploaded).toBe(true);
});

test('public refinements and authentication fit phone and desktop', async ({ page }) => {
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of [
      '/login',
      '/professional/login',
      '/forgot-password',
      '/about',
      '/support',
    ]) {
      await page.goto(path);
      await fits(page);
    }
  }
});
