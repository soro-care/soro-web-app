# Soro backend

NestJS 11, strict TypeScript, Prisma 7 and PostgreSQL. Changes are saved in this local `server` directory; the matching frontend changes are in `../client`. No deployment is performed by building or starting the app.

## Start locally

Use Node 22.12 or later (the repository pins Node 22 through `.nvmrc`). Keep your existing `.env`; use `.env.example` only when setting up a new environment.

```sh
cd server
nvm use
npm ci
npm run prisma:generate
npm run prisma:deploy
npm run build
npm run start:prod
```

For development, use `npm run start:dev` after generation and migration. The default port is 5001. The build emits `dist/main.js`; production builds deliberately disable TypeScript incremental output so cleaning `dist` cannot leave an incomplete executable.

- Liveness: `GET /api/health`
- Database readiness: `GET /api/health/ready` (503 when the database cannot be queried)
- API documentation: `/api/docs`

Start the client in a second terminal. `client/.env.local` now points to `http://127.0.0.1:5001/api`. Backend CORS permits the configured local frontend origins. `NEXT_PUBLIC_API_URL` is embedded during the frontend build: set it to the deployed API before making a deployment build. The client uses Webpack for its production build; `npm run build:turbo` remains available where Turbopack's worker sockets are permitted.

## Configuration

Required: `DATABASE_URL`, distinct `JWT_SECRET` and `JWT_REFRESH_SECRET` values of at least 32 characters. Generate cryptographic keys with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

`ENCRYPTION_KEY` must encode 32 bytes (64 hex characters or base64). Back it up securely: replacing this key makes existing reflections, assessment answers, support messages and counselor notes unreadable. These features fail explicitly when the key is missing. This is server-side encryption at rest, not end-to-end encryption. Existing legacy survey summary fields and booking concerns retain their original storage format.

- `DB_POOL_MAX=5`, `DB_CONNECT_TIMEOUT_MS=10000`: bounded per-process PostgreSQL pool.
- `ALLOWED_ORIGINS`: comma-separated exact frontend origins; required in production. Do not use `*` with credentials. If Next.js selects another port because its default is occupied, add the exact browser origin (for example `http://localhost:3004`) and restart the backend. `localhost` and `127.0.0.1` are separate origins.
- `RESEND_API_KEY`, `EMAIL_FROM` (or `FROM_EMAIL`): registration/reset emails require configured delivery. A Resend-verified sender domain is required. `EMAIL_DELIVERY_MODE=disabled` is restricted to non-production tests/development.
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`: avatar upload storage. Missing configuration returns a service-unavailable error.
- `MEETING_BASE_URL`: defaults to Jitsi. The app generates an unpredictable room URL; it does not create a Zoom/Google Meet meeting or configure a provider password. Hosts manage meeting access in the provider. A private managed meeting integration remains a future project.

Never put secrets into a `NEXT_PUBLIC_` variable or commit `.env` files. Production deploys must provide their own environment configuration; do not deploy the local API URL.

## API connections

All routes below use `/api`. JWT guards enforce ownership/roles on the server.

| Feature                      | Routes                                                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Authentication               | `/auth/register`, `/auth/verify-otp`, `/auth/login`, `/auth/me`, `/auth/refresh-token`, reset/change/logout routes |
| Assessment                   | `/survey/submit`, `/survey/my-survey`, `/survey/update`, `/survey/status`                                          |
| Profile                      | `/profile`, `/profile/avatar`, `/profile/emergency-contacts`                                                       |
| Booking                      | `/bookings`, confirmation/cancellation/completion/rescheduling routes, `/availability`                             |
| Counselor dashboard          | `/professional/stats`                                                                                              |
| Confidential counselor notes | `/professional/bookings/:id/notes`                                                                                 |
| Mood check-ins               | `/moods`, `/moods/:id`                                                                                             |
| SafeSpace journal            | `/safespace/capabilities`, `/safespace/sessions`, `/safespace/sessions/:id/messages`                               |
| Support                      | public `/users/contact`, admin `/admin/support` and `/admin/support/:id`                                           |
| Administration               | `/admin/users`, `/admin/bookings`, `/admin/dashboard/stats`, `/admin/analytics/system`, `/admin/moderation/queue`  |
| Content and training         | `/blog`, `/echo`, `/psn`, `/notifications`                                                                         |

Assessment `answers` preserve all twelve frontend responses and validate nested fields. Medication/substance use is not interpreted as a diagnosis. SafeSpace currently supports persistent reflections, not AI replies; `aiEnabled` is false. Support inbox messages are stored and can be resolved by administrators; sending a reply remains a separate staff action.

Public blog/Echo reads hide unpublished/flagged content. Admin responses exclude passwords and refresh/reset credentials. Access, refresh and password-reset tokens have distinct purposes. Registration stores password hashes and OTP digests rather than plaintext credentials. Existing sessions may need to sign in again after this auth update.

Bookings use PostgreSQL transaction advisory locks and overlap checks for both counselor and client. Availability is recurring by weekday, while reservations use an actual date. Current booking times are Africa/Lagos (UTC+01:00), not the browser's timezone. Multi-timezone scheduling requires an explicit timezone model before expanding beyond this convention.

## Database migrations

The existing migration history is preserved. New additive migrations create mood/support storage and booking indexes, encrypted counselor notes, and an optional encrypted assessment-answer field. They do not remove existing application data. Use `prisma migrate deploy` for reviewed deployment migrations; do not use `db push` against shared environments.

Run migrations once as a deployment step, not simultaneously in every web replica. `scripts/deploy.sh` explicitly runs checks and migrations before a requested Fly deployment. It requires Fly CLI authentication and a `DATABASE_URL` targeting the intended deployment database.

The Dockerfile has a non-root Node 22 runtime and readiness check. Its optional `migrate` build target contains the CLI for migration jobs; the final runtime uses pruned dependencies. Building an image never uses your real database credentials. Docker daemon/image deployment validation is separate from local Node startup verification.

## Verification

```sh
npm run check
npm run format:check
```

`check` runs ESLint, strict TypeScript, unit tests and the production build. Integration tests require a dedicated local PostgreSQL database whose name ends in `_test`; they refuse remote URLs to protect your application data.

```sh
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/soro_test npm run prisma:deploy
TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/soro_test npm run test:e2e -- --runInBand
```

Tests create isolated fixtures and mock email delivery only; authorization, validation, Prisma, transactions and PostgreSQL persistence are real. Tests cover concurrent double bookings, ownership, OTP/reset purposes, profiles, complete assessment answers, PSN reflections, Echo visibility, encrypted mood/journal/counselor notes and support access.

## Cost-conscious scaling

Keep this modular NestJS application and PostgreSQL for the current stage. No new Redis, queue, AI or microservice subscription is needed to run it.

1. **Now:** keep migrations in version control, preserve the encryption key, enable database backups with a tested restore, monitor readiness and actual application errors, and use bounded paginated queries. Limit pool size across all replicas to fit the database connection allowance. See [Prisma connection management](https://docs.prisma.io/docs/orm/prisma-client/setup-and-configuration/databases-connections).
2. **As traffic grows:** measure slow SQL and add indexes based on query plans; move email retries, media work and certificate generation into a durable background queue. Add a transaction outbox so database commits and delivery retries are reliable. Current notification emails are best-effort; there is no delivery queue yet.
3. **Before multiple API replicas:** use shared rate-limit storage and a Socket.IO adapter so connections/events coordinate across replicas. The current in-memory throttle and socket registry are per process. See [Nest rate limiting](https://docs.nestjs.com/security/rate-limiting). Use an appropriate pooled runtime DB URL and migration connection configuration for the database provider.
4. **Before paid/clinical operations:** integrate and verify payment webhooks, secure meeting provisioning, operational audit/retention controls, and approved organizational policies. Do not treat a submitted payment reference as proof of payment. That old placeholder now returns an explicit unavailable response; it cannot grant a professional role.

Additional unfinished services are explicit: AI replies, payment/payout verification, downloadable certificates, follower relationships and configurable admin settings are not implemented. Training completion metadata is available, but is not a generated PDF credential. Automated tests do not verify Resend delivery, Cloudinary uploads, or a live third-party meeting.

Dependency patches were applied without forcing a Prisma major downgrade. Remaining upstream advisories in Swagger/Prisma tooling are documented in `BACKEND-UPDATE.md`; re-run `npm audit` before deployment. Passing tests does not eliminate the need for operational monitoring and a release review.

### Optional full browser integration

The Playwright live test is opt-in and uses no API mocking. Run the compiled backend against your isolated `*_test` database with `NODE_ENV=test`, `EMAIL_DELIVERY_MODE=disabled`, valid test JWT/encryption keys and a matching frontend CORS origin. Never use the real development/production database for this fixture. Build/start the client pointing to that API. Then:

```sh
# In server/; retain these variables for cleanup
export TEST_DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/soro_test
export SORO_LIVE_TEST_FIXTURE=/tmp/soro-browser-fixture.json
node test/browser-fixture.cjs
# In client/, with the same SORO_LIVE_TEST_FIXTURE variable
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3002 PLAYWRIGHT_CHANNEL=chrome npm run test:e2e -- backend.integration.spec.ts
# Back in server/
node test/browser-fixture.cjs cleanup
```

The normal frontend suite skips this test when the fixture variable is absent.

See [workspace update and service setup](./WORKSPACE-SETUP.md) for the admin/professional redesign, roles, blog, contact, email and optional AI configuration.

See [October 7 UI and email update](./UI-AND-EMAIL-UPDATE.md) for the latest visual changes, Cloudinary uploads, starter Drops and confirmed email configuration issue.

See [experience setup and handoff](../docs/SORO-EXPERIENCE-SETUP.md) for the additive migration, Gmail, free Groq AI, privacy controls, community safeguards and current validation.
