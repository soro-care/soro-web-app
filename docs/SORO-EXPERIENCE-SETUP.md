# SORO experience update — local setup and handoff

All implementation files are saved in `/Users/mac/Desktop/soro-web-app/client` and `/Users/mac/Desktop/soro-web-app/server`. No replacement client folder or download is needed. Changes are local; they have not been deployed to a public host.

## What is connected

- Calm blue light/dark themes, original SVG avatars, oval five-feature navigation, quiet appearance, reduced motion and mobile chat viewport handling.
- A persisted, privately named Corner: 30 UTC calendar days of contextual moods; missingness and entry counts; guided breathing/grounding/values tools; authored interactive everyday moments; helpfulness feedback; a participation garden. Plants never wither and difficult moods do not reduce rewards.
- AI buddy modes, reachable support, action previews, encrypted saved conversations with pagination, a categorized editable journal and explicit, inspectable memory that can be revoked. Journals are not automatically sent to AI.
- Five optional starter questions, seven progressive questions, separately stored professional intake/longitudinal records. A research-readiness preference does not authorize sharing to a research project.
- Account-linked stable community pseudonyms, relational comments/reactions/reports, unique and rate-limited reports, bilateral block visibility, dedicated story routes, member visibility checks, small moderated circles and mutual buddy requests without direct messages.
- PSN learning progress and participation rewards. Super admins issue a programme certificate only after enrollment, all module completion and explicit review. This is not clinical licensure or external accreditation. Certificate, enrollment, account and support email checkpoints use the active transport.
- Sensitive assessment answers excluded from routine admin listings; paginated/audited review access; owner-only, paginated account export and current-password deletion, including associated pseudonymous chats.
- Direct public `/help-now` support with published hours, source-check dates and monitoring information, even when AI is unavailable. One shared keyword policy replaces conflicting confidence-based rules.
- Paginated appointments with real detail/room links and a Changes tab. Only the client can accept or decline a professional's proposed time; rejection cancels that appointment. Failed responses keep the confirmation open.

## Start locally

Use Node 22.12 or newer (this workspace was validated with Node 22.23.1). Run in separate terminals:

```sh
cd /Users/mac/Desktop/soro-web-app/server
npm ci
npm run prisma:generate
npm run prisma:deploy
npm run build
npm run start:prod
```

```sh
cd /Users/mac/Desktop/soro-web-app/client
npm ci
npm run build
npm run start -- --port 3004
```

Server configuration lives in `server/.env`; client configuration lives in `client/.env.local` or `client/.env`. Do not commit those files. Set `NEXT_PUBLIC_API_URL=http://127.0.0.1:5001/api` for local use. Public client environment values are baked into the frontend build: rebuild after changing its API URL. Set `ALLOWED_ORIGINS` to the exact frontend origins, including `localhost` and `127.0.0.1` when both are used, and `FRONTEND_URL` to the actual running frontend address. The local configuration now uses `http://localhost:3004` for email links; expired `soro.care` origins have been removed. Local links work on this computer. Before inviting remote users, configure a reachable HTTPS frontend/API host and rebuild the frontend with that API address.

The new migration is `20261010000100_personal_experience`. It is transactional and additive, converts historic embedded Echo comments/reactions into relational records and clears old embedded identifiers. It was tested on a separate fresh database and an upgrade fixture before being applied to the authorized development database. Use `prisma migrate deploy`, never `migrate reset`, against a database containing data. Back up the database and encryption key before future migrations. Rotating the encryption key without a data migration makes existing encrypted records unreadable.

## Gmail, active now

```dotenv
EMAIL_PROVIDER=gmail
GMAIL_USER=teamsoro.care@gmail.com
GMAIL_APP_PASSWORD=
SUPPORT_EMAIL=teamsoro.care@gmail.com
PARTNERSHIP_EMAIL=teamsoro.care@gmail.com
EMAIL_DAILY_SEND_LIMIT=200
```

Enable Google 2-Step Verification and create an [app password](https://support.google.com/accounts/answer/185833). Store it locally without spaces; never put it in client configuration or share it in chat. The transport uses authenticated TLS on Gmail SMTP port 465 and forces the sender to the configured Gmail account. A deployment host must allow outbound SMTP. Gmail authentication, provider acceptance and actual inbox receipt were confirmed; the operator received the delivery test at the nominated address.

Delivery status distinguishes provider acceptance, confirmed delivery where available, failures and ambiguous outcomes. Gmail acceptance alone is not proof of inbox receipt. Ambiguous sends are not retried automatically. The shared database budget defaults to 200 messages per rolling 24 hours and permits at most 400; Gmail can impose its own lower or different limits. Monitor Operations → email status. Verification/resend and reset endpoints still enforce their own limits. Keep a monitored team inbox; SORO does not promise continuous crisis monitoring.

Resend’s adapter is retained but inactive, and an old Resend key cannot trigger fallback delivery. Do not switch back until the domain is renewed and the exact `EMAIL_FROM` domain is verified in Resend. Then explicitly set `EMAIL_PROVIDER=resend`. No domain verification or receipt is claimed for the expired domain.

## Free hosted AI, active now

```dotenv
AI_PROVIDER=groq
AI_MODEL=openai/gpt-oss-20b
GROQ_API_KEY=your-server-only-key
AI_HOSTED_DATA_APPROVED=true
GROQ_ZERO_DATA_RETENTION_CONFIRMED=true
GROQ_FREE_PLAN_CONFIRMED=true
AI_DAILY_REQUEST_LIMIT=100
AI_USER_DAILY_REQUEST_LIMIT=10
```

The operator confirmed [Groq Zero Data Retention](https://console.groq.com/docs/your-data) is enabled and the account remains Free. These configuration flags are an operator assertion; SORO cannot query that setting through the inference endpoint. Do not add billing or upgrade the account for this pilot. The Free tier is shared and rate-limited, not unlimited production capacity; check the account’s current [rate limits](https://console.groq.com/docs/rate-limits) and [billing information](https://console.groq.com/docs/billing-faqs). A real reply was verified through the compiled SORO API using synthetic text, and its saved history was checked for encryption.

A final check encountered HTTP 403, “Access denied. Please check your network settings,” while the operator's VPN was enabled. After the operator disabled it, the same compiled API returned a real Groq reply; history persistence, encrypted storage and reuse of a duplicate reply request all passed. If this recurs, check access from an approved network and the Groq organization/project model permissions; do not expose the key or switch to a paid provider automatically. See [Groq error codes](https://console.groq.com/docs/errors).

Keys stay on the server. Explicit user agreement is required before sharing recent conversation text and enabled memories. Mood reflections use separate agreement, with notes optional. Requests have bounded input/output, a 30-second provider timeout, persisted cross-instance budgets of 100 attempts/day globally and 10/user/day, plus two Groq requests/minute across this application. Failed attempts count toward the budget. Provider 429s produce honest availability feedback; journals, guided tools and support remain usable. Provider usage metadata may remain, and hosted processing may occur outside Nigeria. Assess processor terms and consent notices before inviting public users.

`AI_PROVIDER=disabled` turns off external AI without disabling journaling. Ollama remains an alternative if you later supply a hosted model server; it needs compute capacity. Private wellbeing content is not sent to Gemini’s unpaid tier. Voice and passive emotion inference are not implemented.

## Validation and limits

Production lint/type checks and builds pass for both workspaces. Backend validation includes unit tests and isolated PostgreSQL integration tests for ownership, encrypted persistence, concurrent initialization, activity duration and feedback, report deduplication, circle visibility, certificate eligibility, memory revocation, research withdrawal and complete account export/deletion. Browser validation covers desktop/mobile layouts, real API persistence and guided timers. Test fixtures use a separate local database and synthetic accounts; no user data is used for those tests.

Final validation on 10 October 2026:

- Backend: 30 unit tests and 29 PostgreSQL integration tests passed; lint, TypeScript and production build passed.
- Frontend: lint, TypeScript and production build passed; all 26 browser tests passed. Experience layouts were checked in both themes at 320, 360, 390, 430, 768 and 1440px; public/workspace tests also cover larger desktop sizes. A real 30-second minimum, pause/resume and saved feedback were exercised.
- All eight migrations are applied to the authorized development database. The running API returned `200` for liveness and database readiness; frontend, public support, API docs and real published Drops responded successfully. CORS accepted the actual local frontend origin.
- Gmail test receipt was confirmed by the operator. A real Groq reply was verified with synthetic text, saved history and encrypted database storage. No public deployment was performed.

These browser viewport checks are not physical low-end Android or iOS keyboard/performance testing. Carry out that device pass, a small invited pilot and load/restore checks before broad release. The installable PWA has a network-only service worker; private pages/API data are not cached and offline chat submission is not promised.

On 10 October 2026, `npm audit --omit=dev` reported zero advisories in both installed production dependency trees. Compatible dependency patches were applied and Prisma generation/migrations/builds retested. Full development-tool audits still report five high frontend advisories in the Next lint toolchain and twenty moderate backend advisories in development tooling. They are not included in the production-only audit result; no forced framework downgrade was applied. Track upstream tool updates, keep untrusted projects out of the build environment and repeat audits when updating dependencies. An audit is not a guarantee that an application has no vulnerabilities.

The Nigerian resource directory was checked against published [She Writes Woman](https://www.shewriteswoman.org/) and [MANI](https://mentallyaware.org/get-screened/) information on 10 October 2026. Telephone services were not called. Qualified professional review remains explicitly pending. Keyword checks and models can miss urgent situations; support never depends on a detector granting access. Guided tools adapt [NHS breathing guidance](https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/) and [WHO stress guidance](https://www.who.int/publications/i/item/9789240003927); authored stories are fictional practice, not clinical assessments.

Before a broad public launch, complete professional safeguarding/resource review, a moderation plan, a legally reviewed privacy policy and retention schedule, backup/restore drills and processor agreements. Deletion covers linked active-database records; delivered email, external media, infrastructure backups/provider metadata and unattributable historic anonymous records need a separate operational process. `/privacy` honestly explains current controls and these limits.

Clinical outcome prediction remains a separate research track: define outcomes, reviewed consent/protocols, validated instruments, clinician involvement, longitudinal data, external validation and uncertainty reporting. Mood observations and garden/PSN points are not diagnostic or causal evidence.

Keep NestJS, PostgreSQL/Prisma and Next.js for the pilot. Costs can stay low with one small API instance, pooled database connections, local SVG assets and shared budgets. At growth, add observed capacity limits, a dedicated queue worker, external rate-limit state, database indexes/retention based on measured queries, provider budget monitoring and staffed moderation. Do not add paid services until there is a justified capacity need and authorization.
