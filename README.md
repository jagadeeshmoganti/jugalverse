# Jugalverse

Jugalverse is a private personal planning, journal, trips, and memories MVP built with Next.js, Tailwind, Supabase-ready auth, and a PWA manifest.

The local build has two modes:

- Real sign-in: only works after Supabase credentials are added.
- Preview mode: intentionally separate, so random email/password values do not fake a login.

Preview mode saves plans in the current browser with local storage. That makes
it usable for testing, but it is not cross-device sync. Supabase is still needed
before phone, laptop, and tablet share the same live data.

## Local setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

For a temporary phone preview on the same Wi-Fi network, open the network URL
printed by the dev server. In this current session it is:

```text
http://10.0.0.123:3000
```

This only works while the laptop dev server is running and both devices are on
the same network.

## Real private login and storage

The app runs locally in preview mode until Supabase credentials are added.

1. Create a Supabase project.
2. Enable email/password authentication.
3. Copy `.env.example` to `.env.local`.
4. Add:

```bash
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
SUPABASE_SECRET_KEY=your-secret-key
JUGALVERSE_OWNER_USER_ID=your-auth-user-id
JUGALVERSE_COMMAND_TOKEN=a-long-random-private-token
```

If your Supabase dashboard still shows legacy keys, the app also supports
`NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`.

## Suggested Supabase tables

```sql
create table plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  title text not null,
  date date not null,
  kind text not null default 'plan',
  place text,
  note text,
  created_at timestamptz default now()
);

create table journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  title text not null,
  body text not null,
  mood text,
  entry_date date not null default current_date,
  created_at timestamptz default now()
);

create table memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  title text not null,
  image_url text,
  note text,
  memory_date date,
  created_at timestamptz default now()
);
```

## Chat-to-calendar command API

The app includes `POST /api/quick-plan` so a trusted assistant or automation can add plans without opening the UI.

Request:

```bash
curl -X POST https://your-domain.com/api/quick-plan \
  -H "Authorization: Bearer $JUGALVERSE_COMMAND_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"command":"Block Sep 22 for dunes sunset picnic"}'
```

The endpoint requires:

- `SUPABASE_SECRET_KEY`
- `JUGALVERSE_OWNER_USER_ID`
- `JUGALVERSE_COMMAND_TOKEN`

Do not expose the secret/server key in browser code. Keep it only in Vercel or local server environment variables.

Deploy to Vercel after adding the same environment variables in the Vercel project settings.

## Best phone setup

1. Deploy the app to Vercel for a permanent HTTPS URL.
2. Send that URL to yourself on WhatsApp.
3. Open the URL on your phone.
4. Use Add to Home Screen / Install so Jugalverse sits like a normal app.
