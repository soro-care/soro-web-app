# UI and delivery update — October 7, 2026

All changes are saved in the existing local `client/` and `server/` folders. The normal frontend is on port 3004 and the backend on port 5001.

## Interface changes

- User and professional authentication share a deep-blue desktop banner with the existing community-hands illustration. Admin authentication retains its mint identity. Forgot-password controls now use the same blue palette.
- Professional overview uses quiet white cards, blue headings/actions, actual appointment data and a small amount of mint. The resource page follows the same hierarchy.
- About has a larger, uncropped-looking founder presentation and community panel. Its YouTube section loads an embed only after the visitor presses play.
- Support retains the primary blue for its action button and selected enquiry category.
- PSN has a reusable blue banner with waves and community artwork. Artwork is hidden on narrow phones to keep the heading readable. The hard-coded fictional leaderboard has been replaced by the signed-in learner's real completed-module milestones. New applicants now see the application steps, and accepted applicants see enrollment guidance instead of a broken payment-page link.

## About video

Add the real Soro introduction URL to `client/.env.local`:

```dotenv
NEXT_PUBLIC_SORO_VIDEO_URL=https://www.youtube.com/watch?v=YOUR_VIDEO_ID
```

Standard YouTube watch links, shorts links and `youtu.be` links are supported. Restart development or rebuild production after changing it. Until a valid URL is supplied, the section honestly displays “Our story, on screen soon.” It does not play an unrelated sample video.

## Drop images and starter content

The editor accepts local JPG, PNG and WebP files up to 5 MB. `POST /api/admin/posts/image` checks administrator access, file size and file signatures, then uploads to `soro-drops` in the configured Cloudinary account. Covers retain their proportions and are limited to 1600 pixels; avatar cropping is unchanged. The returned HTTPS URL is previewed and saved with the article when Save/Publish is clicked. Existing image URLs remain supported. An upload failure keeps the previous cover.

The development database now contains these three published starter articles:

- `a-little-room-to-pause`
- `listening-without-having-all-the-answers`
- `your-first-reflection-can-be-one-sentence`

Their covers were successfully uploaded to Cloudinary from existing project assets. The seed is repeatable and does not overwrite an existing article. Run `node scripts/seed-starter-drops.cjs --development` from `server/` if needed. It refuses `NODE_ENV=production`.

This database had no administrator account, so the seed uses a **suspended, unverified, unprivileged system author** named Soro Editorial, with a random password that is not retained. It cannot sign in and does not grant admin access. Its metadata explicitly identifies it as a system byline rather than a person providing consent. Your real admins can edit the articles once their accounts are configured.

## Email: confirmed cause and free setup

Resend rejected the configured `hello@soro.care` sender with HTTP 403: **the `soro.care` domain is not verified**. A second diagnostic checked the previous `mail.soro.care` subdomain and received the same result. These checks used Resend's official `delivered@resend.dev` simulator; no real user was emailed.

This is a provider/domain configuration issue. Changing the UI or suppressing the 503 would not deliver a verification code. The code now records an actionable, sanitized failure reason in the super-admin Operations delivery list. Permanent sender/credential failures stop immediately; transient failures retain bounded retries. The additive `20261007000100_email_diagnostics` migration was applied to the development database.

To restore sending without a paid upgrade:

1. Open the **same Resend account/team that owns the configured API key**, then [Domains](https://resend.com/domains).
2. Add/verify `soro.care` to keep `EMAIL_FROM=hello@soro.care`. Alternatively verify `mail.soro.care` and set `EMAIL_FROM=Soro <noreply@mail.soro.care>`.
3. Copy the exact DNS values Resend provides into the domain's DNS provider. Complete its SPF/DKIM verification; do not guess values or replace unrelated mail-routing records. See [Resend's domain instructions](https://resend.com/docs/dashboard/domains/introduction).
4. Ensure the server key allows sending from that verified domain. Keep the key server-side. A sending-only key is fine for delivery; the optional Operations status refresh needs read access to sent emails.
5. Keep the account on the **Free** transactional plan and leave paid add-ons/transactional overages disabled. Check the current allowance in [Resend pricing](https://resend.com/pricing) and the account dashboard; the free daily limit is 100 emails. No plan or billing setting was changed by this work.
6. Restart the backend if you changed `EMAIL_FROM` or the key. Then register again or request a fresh verification code. Old expired codes are not resent automatically.

**Real delivery remains blocked until domain verification is complete.** No successful recipient-inbox delivery is claimed. The account's actual billing plan cannot be confirmed with its restricted key. Cloudinary likewise continues to use your existing account; no plan upgrades were made.

## Verification

- Client and server production builds, lint and TypeScript checks passed.
- 12 server unit tests and 18 database integration tests passed.
- 19 browser regression tests passed, including mobile/desktop auth, About, Support, professional layouts and multipart image upload.
- Uploaded all three real starter covers to Cloudinary and rendered a published article without browser runtime errors.
- The integration-test command now enables Node's VM module support, as required by Nest's ESM file-signature validator under Jest. Production file validation remains enabled; it does not trust a renamed file's MIME header alone.

The selected YouTube URL and successful real email delivery remain to be supplied/verified. Existing unrelated provider integrations and the prior dependency-audit limitations in BACKEND-UPDATE.md are unchanged.


## Database timeout follow-up — October 7, 2026

The reported `Connection terminated due to connection timeout` came from PostgreSQL connection acquisition. Three fresh read-only connections to the configured pooled Neon endpoint subsequently succeeded (about 1.7 seconds each). This establishes current reachability, not the cause of the earlier interruption; provider/network interruptions can still occur.

- There is now one database pool configuration. The unused second Prisma service was replaced by that configuration to avoid accidentally creating a client without the Prisma 7 adapter.
- A transient connection-acquisition failure gets one retry after 200 ms. Queries and transactions already started are **never replayed**. Invalid credentials and an exhausted pool are not retried.
- The pool stays bounded at five clients, with a 10-second acquisition timeout per attempt and 30-second idle cleanup. TCP keepalive is enabled; no SQL heartbeat was introduced.
- Exhausted connection recovery returns a sanitized HTTP 503. Existing validation, authorization, conflict and not-found responses remain intact.
- Browser API and refresh timeouts are now 30 seconds. A temporary network/database failure does not erase tokens. The browser withholds unverified account content, and refreshing the login page revalidates the retained session. An invalid/revoked session still clears credentials.

Keep `DATABASE_URL` on the provider's pooled endpoint, retaining its required TLS settings. No database URL, credentials, TLS verification, data or hosting plan was changed. If you increase `DB_CONNECT_TIMEOUT_MS`, account for both attempts in your proxy/browser request budget. A persistent outage or database capacity limit still requires checking the provider dashboard and network.

Resend's unverified-domain error is independent of this database issue. Complete the DNS steps above before requesting another verification email.

Follow-up verification: both production builds, lint and TypeScript checks passed; 25 server unit tests, 18 database integration tests and four focused browser regressions passed. A simulated first-connection timeout recovered through the compiled Prisma service against the configured database. The restarted server on port 5001 returned 200 for health, database readiness and public posts, plus a successful CORS preflight for `http://localhost:3004`.
