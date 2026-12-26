# Workspace update — October 6, 2026

Changes are saved directly in this project's `client/` and `server/` folders. No replacement download is needed. Nothing has been published or deployed to production.

## What is connected

- Responsive mint-accent admin workspace, shared navigation, mobile drawer and refreshed sign-in screens.
- Admin Soro Drops editor: draft, preview, publish, update, unpublish and delete. Public endpoints hide drafts; content HTML is sanitized when rendered.
- Support, general enquiries and partnerships share a persisted contact flow with an admin inbox. Partnership organization details are retained.
- Super-admin peer application review and training enrollment, moderation, detailed analytics, operations and email status views.
- Professional workspace with actual booking data, session notes, availability tools, reputable external resources and enrolled training progress.
- SafeSpace stores encrypted journal messages and optional AI replies. Mood reports summarize actual check-ins from the last 30 days. AI reports are displayed for the current visit rather than stored as clinical records.

## Roles

| Capability | Admin | Super admin |
|---|---|---|
| Overview, people, booking operations, support inbox | Yes | Yes |
| Create/edit/publish/delete Drops | Yes | Yes |
| Approve peer applications and grant training access | No | Yes |
| Moderate Echoes and approve blog comments | No | Yes |
| Detailed analytics and operational/email status | No | Yes |
| Change privileged account roles | No | Yes |

These permissions are enforced by the API as well as navigation. Peer training enrollment does **not** grant the clinical professional role. Do not make a public registration endpoint create administrators.

## Startup and database

Use Node 22.12 or newer. From the project root:

```sh
npm --prefix server ci
npm --prefix server run prisma:generate
npm --prefix server run prisma:deploy
npm --prefix server run check
npm --prefix server run start:prod
```

In another terminal:

```sh
npm --prefix client ci
npm --prefix client run check
npm --prefix client run start -- --port 3004
```

Use `dev` instead of `start` for frontend development. Do not start a second server on a port already in use. Keep `NEXT_PUBLIC_API_URL` pointed at the API's `/api` URL, and include the exact frontend origin in `ALLOWED_ORIGINS`. Rebuild the frontend after changing `NEXT_PUBLIC_API_URL`.

Applied to your authorized development database on October 6, 2026. The additive `20261006000100_workspace_features` migration adds contact categories, encrypted email retry records, AI request allowances and reply deduplication. It does not delete existing data. Preserve and back up `ENCRYPTION_KEY`; replacing it makes existing encrypted content unreadable.

Readiness: `GET /api/health/ready`. Interactive API reference: `/api/docs`.

## Email setup and delivery

Set server-only `RESEND_API_KEY`, `EMAIL_FROM` (legacy `FROM_EMAIL` is also accepted), `SUPPORT_EMAIL` and optionally `PARTNERSHIP_EMAIL`. Configure real monitored mailboxes for the contact recipients. The partnership address falls back to support if omitted.

Verify the sending domain's SPF/DKIM records in [Resend](https://resend.com/docs/dashboard/domains/introduction). The key must permit sending; the operations delivery refresh also requires permission to retrieve sent emails. The configured key returned `restricted_api_key` when listing domains, so domain verification could not be inspected with it. Confirm the domain in the Resend dashboard; sending may still be permitted by this restricted key. Credentials being present does not prove that the domain, account or recipient inbox accepts mail.

Checkpoints include verification/reset OTPs, welcome messages, booking requests and status changes, professional rescheduling/completion, peer applications/review/enrollment, support acknowledgements and team notifications. Contact notification emails contain a reference rather than the private message body.

The database-backed worker retries transient failures at most three times, with a stable provider idempotency key. Pending email content is encrypted and expires after eight minutes to avoid retrying stale OTPs; accepted or exhausted payloads are cleared. The API must remain running for retries. Failed records remain visible in Operations. An `Accepted` result is not proof of inbox delivery: refresh the provider status to see delivered/bounced events. This release uses manual status refresh, not delivery webhooks. Automated tests mock the provider and do not send real emails.

## Optional AI setup

AI defaults to `disabled`; journaling and mood statistics continue working. Select one provider in `server/.env` and restart the backend. Keys must never be placed in client environment variables.

For local inference without per-request API charges:

```dotenv
AI_PROVIDER=ollama
AI_MODEL=your-installed-local-model
OLLAMA_BASE_URL=http://127.0.0.1:11434
```

Install and run [Ollama](https://docs.ollama.com/api/chat), download a model appropriate for your available RAM, and test its response quality. Set Ollama's `OLLAMA_NO_CLOUD=1` when private local-only inference is required; do not select a cloud model. Localhost must refer to the API host (or use your private network service address). Hardware, hosting and electricity still have costs. Soro does not assert that an arbitrary configured Ollama server is private.

For a hosted option using an OpenAI API key:

```dotenv
AI_PROVIDER=openai
AI_MODEL=gpt-5.4-mini
OPENAI_API_KEY=your-server-only-key
AI_HOSTED_DATA_APPROVED=true
```

[GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini) is one supported small hosted option; check current pricing and access for your account. The implementation uses Responses with `store:false`. This does not promise zero retention: review [OpenAI's data controls](https://developers.openai.com/api/docs/guides/your-data) before enabling hosted processing. An existing key can be reused if its project has appropriate access and billing.

Alternatively, `AI_PROVIDER=gemini`, `AI_MODEL=<available model>` and `GEMINI_API_KEY` use Google's GenerateContent API, also requiring `AI_HOSTED_DATA_APPROVED=true`. Review [Gemini pricing and data-use terms](https://ai.google.dev/gemini-api/docs/pricing): free-tier data handling differs from paid service and should not be assumed appropriate for sensitive wellbeing notes.

All providers have a 30-second timeout, bounded input and output, and persisted UTC daily request allowances (default 100 global and 10 per user). Configure `AI_DAILY_REQUEST_LIMIT` and `AI_USER_DAILY_REQUEST_LIMIT`. These are request limits, not a guaranteed currency spending cap; configure provider billing controls too. Failed requests consume an allowance to prevent retry storms.

The interface requires explicit user consent before sharing reflection context; adding mood-note excerpts requires a separate choice. Account IDs are not appended to prompts, but user-written notes can contain personal information. No automatic clinical diagnosis, risk score or emergency monitoring is provided. Simple urgent-language matching returns fixed crisis guidance without calling a provider; it is not comprehensive crisis detection. Review model quality and safety with representative synthetic examples before a public rollout. Live AI quality/billing and email inbox delivery are not established by mocked integration tests.

## Scaling without unnecessary infrastructure cost

Keep the modular NestJS/PostgreSQL stack initially. Use bounded database pools, monitor latency/errors and back up encrypted data plus keys. The email retry table and AI allowances already persist across restarts; their atomic claims support multiple API instances. At larger volumes, move retries to a dedicated worker, add authenticated delivery webhooks and an operational audit trail, set metadata retention policies, and use shared throttling before scaling API replicas. Load-test against expected traffic before increasing pool sizes. Avoid moving to microservices until actual load or team boundaries justify it.

Payment/payout processing, downloadable certificates and external meeting-host controls remain separate integrations. The previous dependency advisory notes in BACKEND-UPDATE.md still apply; this update does not claim a clean dependency security audit.

## Verification completed locally

- Client and server lint, strict TypeScript checks and production builds passed.
- 12 backend unit tests and 17 integration tests against an isolated real PostgreSQL database passed.
- 17 browser regression tests passed, including workspace layouts at 320, 390, 768 and 1440 pixels, admin restrictions, draft creation, contact categories and mood reports.
- A separate browser-to-real-API test passed for login, mood persistence and journal recovery after reload. It used temporary local data; its fixture was removed afterward.
- The rebuilt normal backend started on port 5001 and returned HTTP 200 with `database: connected` from `/api/health/ready`. The frontend origin `http://localhost:3004` passed the CORS check.
- The configured development database now has all six migrations applied. Your existing frontend development server remains on port 3004.

Provider responses were mocked for automated AI/email tests. No live model request or real email was sent as part of these tests. These checks establish the tested behavior, not a guarantee that every device or future condition is bug-free.

See [October 7 UI and email update](./UI-AND-EMAIL-UPDATE.md) for the latest visual changes, Cloudinary uploads, starter Drops and confirmed email configuration issue.
