# LeadFlow

LeadFlow is a demo inquiry form and password-protected pipeline for Cedar & Co.
Cleaning. New inquiries are stored in Supabase, assigned by service, and trigger
a visitor confirmation and team notification through Resend. Overdue reminders
and quote follow-ups can run from the admin pipeline or the daily Vercel Cron.

## Requirements

- Node.js 20.9 or newer
- A Supabase project with the `inquiries` and `email_log` tables
- A Resend account and a verified sender address

## Configure environment

Create `.env.local` in the project root:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
ADMIN_PASSWORD=choose-an-admin-password
SESSION_SECRET=choose-a-long-random-secret
CRON_SECRET=choose-a-separate-long-random-secret
RESEND_API_KEY=your-resend-api-key
EMAIL_FROM="Cedar & Co. Cleaning <demo@your-verified-domain.com>"
NOTIFY_OVERRIDE_TO=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Keep `.env.local`, the Supabase service-role key, Resend key, admin password, and
session and cron secrets private. Environment files are ignored by Git. Set
`NOTIFY_OVERRIDE_TO` to send team notifications to a test inbox; when unset,
team notifications go to the fictional team addresses. Follow-up emails also
use this override when set; otherwise, quote follow-ups go to the customer and
overdue reminders go to the assigned team member. Emails to `example.com`
addresses are blocked.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000/admin/login](http://localhost:3000/admin/login) and
sign in with `ADMIN_PASSWORD`.

## Seed demo inquiries

```bash
npm run seed
```

Seeding deletes all existing rows from `email_log` and `inquiries` before
inserting 14 fictional inquiries. Use it only with a demo Supabase project.

## Spam limits

The inquiry endpoint allows up to five inquiries per IP address and three per
email address in a rolling hour. Client IPs are stored only as a keyed SHA-256
hash.

## Automatic follow-ups

The daily Vercel Cron job calls `/api/cron/followups` at 08:00 UTC. Configure
`CRON_SECRET` in the deployment environment; requests must include it as a
Bearer token. The admin pipeline also lets you run follow-ups manually.
