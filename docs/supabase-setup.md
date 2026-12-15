# Supabase setup for the pilot

Everything below fits the **Free** plan (200 peak realtime connections and 2M
messages a month cover a 100-person event). Free projects pause after 7 days of
low activity, so keep test traffic flowing in the weeks before the event.

## 1. Create the project

1. Create a project at supabase.com. Pick the region closest to Ghana
   (an EU region such as London or Frankfurt).
2. Copy the project URL and the **publishable** key into `.env.local`
   (and into Vercel's environment variables).
3. Apply the migrations in `supabase/migrations/` in order, using the Supabase
   CLI (`npx supabase db push`) or the SQL editor.

## 2. Auth settings

- **Email provider:** enable "Email OTP". Set the email template to show the
  6-digit `{{ .Token }}` rather than a magic link.
- **Custom SMTP (required):** Supabase's built-in email sends only 2 messages
  an hour and only to team members. Connect a free-tier transactional email
  service under Authentication → SMTP.
- **Rate limits (raise before the event):** sign-in limits are per IP address
  (default 30 requests per 5 minutes). Venue Wi-Fi and mobile networks put many
  phones behind one IP, so raise "sign-ups and sign-ins", "verification" and
  "emails sent per hour" for event day.
- **Google sign-in:** create an OAuth client in Google Cloud, add the Supabase
  callback URL, and enable the Google provider. Add the site's
  `/auth/callback` URL to Auth → URL configuration → Redirect URLs.
- **Site URL:** set to the pilot address (for example the free `vercel.app`
  address).

## 3. Realtime

Use private channels only. The migration adds an RLS policy on
`realtime.messages` so a signed-in user can listen to `event:<event_id>` (if a
member) and `user:<their_id>`. Clients never broadcast; the server does.

## 4. Privacy checks

`npm test` runs the privacy suite against the real migrations in an in-process
Postgres. It must pass before any deploy.
