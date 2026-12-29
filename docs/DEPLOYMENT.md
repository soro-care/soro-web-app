# Deploying Soro

## Current targets

- API: Fly app `soro-care`, currently addressed at `https://soro-care.fly.dev`.
- Web: Next.js in `client/`. Connect the repository to a Vercel project with Root Directory `client`. A Vercel project link is not stored in this checkout.
- Database: PostgreSQL, configured through the API's `DATABASE_URL` secret.
- Email: the current code defaults to Gmail. Resend is available when `EMAIL_PROVIDER=resend`, `RESEND_API_KEY` and a verified `EMAIL_FROM` are configured.

## Fly

The production workflow deploys changes under `server/` on `main`. Configure a scoped `FLY_API_TOKEN` secret in the GitHub `production` environment. Fly must already have `DATABASE_URL`, distinct `JWT_SECRET` and `JWT_REFRESH_SECRET`, `ENCRYPTION_KEY`, email credentials, `FRONTEND_URL` and `ALLOWED_ORIGINS` configured. See `server/.env.production.example` for names.

The Fly release command runs `prisma migrate deploy` using Fly's database secret before starting the new image. Check the database backup and migration history before the first release. The readiness check requires a working database. The API listens on port 5001.

To deploy from an authenticated machine, run `flyctl deploy --remote-only` from `server/`. Use `flyctl status -a soro-care` and check `/api/health/ready` after release.

## Vercel

Import `soro-care/soro-web-app` into Vercel, select Next.js and set Root Directory to `client`. Use Node.js 22 and the default Next.js build command. Set the production environment variable `NEXT_PUBLIC_API_URL` to `https://soro-care.fly.dev/api`. It is included in the browser build, so redeploy after changing it. The production build rejects missing or local API URLs.

Connect the Git repository with `main` as the production branch. Set preview API URLs to a suitable staging API if previews are enabled. Set the API's `FRONTEND_URL` and `ALLOWED_ORIGINS` to the actual Vercel production URL and any approved custom domains. Origins must include the scheme and have no trailing slash. Redeploy the API after changing its Fly secrets.

## Domain

Add `sorocare.com` to the Vercel project and apply the DNS records shown by Vercel at the registrar. Wait for verification and HTTPS. Set `NEXT_PUBLIC_APP_URL=https://sorocare.com` and rebuild. An API subdomain can be added to Fly with its certificate and DNS instructions. If the API URL changes, update `NEXT_PUBLIC_API_URL` and redeploy the frontend. Update `FRONTEND_URL` and `ALLOWED_ORIGINS` on Fly to match the web origin. Keep the platform URLs available during the transition.

See [Sessions, contact and email](SESSION-AND-CONTACT-SETUP.md) for the calling
provider, email verification and release checks.

Never commit environment files or secret values. Set them in the respective service dashboards or secret stores.
