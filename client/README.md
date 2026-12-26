# Sọ̀rọ̀ frontend

Next.js App Router, React, TypeScript, Tailwind CSS, Radix UI, React Query, and Zustand. The existing blue brand, illustrations, and light/dark themes are retained.

## Run locally

Use Node.js 22.12 or newer (the `.nvmrc` selects Node 22).

```bash
cd client
nvm use
npm ci
```

Create `.env.local` from `.env.example` if you need a different backend address. Do not overwrite an existing environment file. The default API URL is `http://localhost:5001/api`.

```bash
npm run dev
```

Open http://localhost:3000. The frontend starts without a database or API connection; account features and content requests need the Soro backend running separately. Configure backend CORS to allow the frontend origin. `NEXT_PUBLIC_API_URL` is embedded at build time, so rebuild after changing it for production. Never put secrets in a `NEXT_PUBLIC_` variable.

For a production build and server:

```bash
npm run build
npm run start
```

Literata fonts are bundled locally, with their license in `public/fonts/literata/OFL.txt`. Builds do not need Google Fonts access. The production service worker uses network requests only and removes legacy private API caches; this is not an offline application.

## Verification

```bash
npm run lint
npm run typecheck
npm run format:check
npm run build
```

Run browser checks against an already running development or production server:

```bash
npx playwright install chromium
npm run test:e2e
```

If Google Chrome is installed, use `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e` instead of installing Chromium. The default test URL is `http://127.0.0.1:3000`; override it with `PLAYWRIGHT_BASE_URL` if needed. If port 3000 is occupied, use `npm run start -- --hostname 127.0.0.1 --port 3001`.

The suite checks public layouts at 320, 390, 768, 1024, 1440, and 1920 pixels, selected signed-in layouts at 320 and 1440 pixels, keyboard navigation, theme persistence, authentication errors, profile requests, booking requests, mood sheets, and PSN loading/submission errors. API responses are mocked: these tests verify frontend behavior and request payloads, not database persistence or live service availability. Physical device/browser testing remains advisable before release.

## Code organization

- `src/components/ui`: reusable accessible primitives and variants.
- `src/components/shared`: navigation, booking form, assessment, and sheet components.
- `src/components/home`: public landing page sections.
- `src/lib/api`: typed API adapters and the shared token refresh client.
- `src/lib/stores`: authentication and survey state.
- `src/lib/navigation.ts`: client navigation destinations.
- `src/app/globals.css` and `tailwind.config.ts`: design tokens, spacing, typography, safe areas, and motion preferences.
- Route groups separate client, authentication, and admin layouts. Professional routes live under `/professional`.

Prefer shared primitives and API adapters over new one-off controls or fetch logic. Preserve loading, empty, error, and disabled states. Use content-driven layouts with `min-w-0`, responsive grids, fluid type, and explicit image `sizes`; do not mask overflow with a global overflow rule. API authorization must enforce roles independently of the frontend cookie, which is only a routing hint.

## Backend integration

The companion NestJS backend now persists surveys (including all twelve answers), mood check-ins, SafeSpace journal entries, counselor notes, emergency contacts and support requests. It serves live admin user/booking lists, moderation, analytics and counselor dashboard counts. See `../server/README.md` for startup, migration and test instructions.

The local `.env.local` points to `http://127.0.0.1:5001/api`; `.env` has been preserved. Set the production API URL explicitly when building for deployment. Standard builds use Webpack; `npm run build:turbo` is available for environments that permit Turbopack worker sockets.

SafeSpace now offers consented hosted AI replies, a private categorized journal and optional editable memory. Payments, payouts, ratings and configurable admin settings are not connected. These screens do not claim to have completed unavailable operations. Profile includes paginated account export and current-password deletion. Privacy and terms still need approved organization content.

Frontend regression tests include mocked contracts plus isolated real-API persistence and guided activity checks. The backend integration suite uses real PostgreSQL persistence. Recheck dependency advisories and verify external email/media/meeting providers before a public release.

See [workspace update and service setup](../server/WORKSPACE-SETUP.md) for the admin/professional redesign, roles, blog, contact, email and optional AI configuration.

See [experience setup and handoff](../docs/SORO-EXPERIENCE-SETUP.md) for the blue mobile experience, Corner, community, Gmail and free hosted AI.
