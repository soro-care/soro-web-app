# Sessions, contact and email

## Session calls

The API creates a locked Whereby Embedded room when a professional confirms a
booking or a client accepts a new time. Existing confirmed bookings with old
links are upgraded on their first authorized join. The professional receives the
host link, while the client receives the guest link. The host must admit the
guest. Audio bookings can use the microphone with the camera off.

Set `WHEREBY_API_KEY` in the backend's secret store and keep the existing
`ENCRYPTION_KEY` stable. The database migration adds encrypted host credentials.
Run `npm run prisma:deploy` from `server/` against the intended database before
starting the new API. The existing Fly release command also runs migrations.

The join page opens the provider's hosted call. It allows access from 15 minutes
before the appointment until 15 minutes after its end, using West Africa Time.
Booking status is managed by the client and professional. Completion is marked
by the professional. Whereby attendance is not used to update booking status.

Whereby's free plan is for evaluation and has a 30-minute meeting limit and
monthly participant-minute allowance. Check the current
[pricing](https://whereby.com/information/embedded/pricing). Before handling real
care sessions, review privacy, data processing, applicable health-data rules
and the provider's contract options with your compliance team. A suitable paid
plan and agreements may be required. Longer sessions also require an eligible
plan. The app does not verify plan eligibility automatically.

## Contact and email

The public contact form is at `/contact` and existing `/support` links still work.
Signed-in users can use `/help` without leaving their account area. Requests are
saved as encrypted support tickets and can be reviewed in the admin support
area. Notification and receipt emails use the backend email provider.

For production, set the following in the relevant service settings.

- Vercel `NEXT_PUBLIC_APP_URL=https://sorocare.com` and
  `NEXT_PUBLIC_API_URL` to the public backend URL ending in `/api`. Rebuild after
  changing these values.
- Backend `FRONTEND_URL=https://sorocare.com` and
  `ALLOWED_ORIGINS=https://sorocare.com`, adding any other exact origins that
  should be allowed.
- For Resend, verify `sorocare.com` in Resend using the DNS records it provides.
  Set `EMAIL_PROVIDER=resend`, `RESEND_API_KEY` and
  `EMAIL_FROM=SORO <hello@sorocare.com>` in the backend secret store. A key must
  have permission to send from the verified domain and read delivery status.
- Alternatively, keep `EMAIL_PROVIDER=gmail` with the configured Gmail account
  and app password. Gmail sends from that account and does not provide
  recipient inbox delivery confirmation.
- Set `SUPPORT_EMAIL` and `PARTNERSHIP_EMAIL` to monitored inboxes. Create or
  forward any public `@sorocare.com` addresses used on the website. Domain
  purchase alone does not create mailboxes.

Resend acceptance and delivery events are tracked separately. The backend
checks recent accepted messages periodically. Delivery can still fail or land
in spam. Review the admin email diagnostics and test an actual recipient
inbox after deployment. Never commit API keys or app passwords.

## Release checks

1. Back up the database and apply the migration through the normal backend
   release process.
2. Configure the backend secrets and verify the sending domain. Check the
   backend readiness endpoint and admin email diagnostics.
3. Rebuild the frontend with the production API and app URLs.
4. Submit a contact request, confirm the ticket and check both email inboxes.
5. Create a test booking, confirm it as the professional, and join as both
   participants during the join window. Test audio, video, cancellation,
   rescheduling and completion.
