# Recall

Recall is a Next.js spaced repetition app with Google sign-in, a topic library, daily reminders, on-time karma, and Anki-style flashcards. Authenticated data is stored in Supabase; local preview mode stores data in the current browser.

## Run locally

```bash
npm install
npm run dev
```

Without Supabase settings the app opens in local preview mode. To enable Google sign-in and account sync, set these in `.env.local` and in your deployment environment:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

The older `NEXT_PUBLIC_SUPABASE_ANON_KEY` variable is supported. Restart the development server after changing environment variables.

## Supabase setup

1. Run [`supabase/schema.sql`](supabase/schema.sql) in the Supabase SQL Editor. It creates the required tables and RLS policies and upgrades the earlier `topics` table.
2. In Supabase Authentication → Providers, enable Google and configure your Google OAuth client.
3. Set the Supabase Site URL to your deployed app URL and add local and deployed app URLs to its allowed redirect URLs. In Google Cloud, authorize `https://<project-ref>.supabase.co/auth/v1/callback` as a redirect URI.
4. Set the two Supabase environment variables above in your host and redeploy.

The schema grants table access to the `authenticated` role and uses RLS to restrict each account to its own data. Never put a Supabase secret or service-role key in a `NEXT_PUBLIC_` variable.

## AI flashcards

The app generates three question-and-answer cards from a topic, its notes, and its link through OpenRouter. No model server needs to be deployed separately. Add a server-only API key to `.env.local`:

```dotenv
OPENROUTER_API_KEY=your-openrouter-api-key
OPENROUTER_MODEL=openrouter/free
```

Restart the development server after changing `.env.local`. In production, add these variables in your hosting provider. Never prefix the OpenRouter key with `NEXT_PUBLIC_` or expose it in client-side code. Free OpenRouter models are rate-limited (currently 50 requests/day and 20/minute); the free model router may select different models as availability changes. See [OpenRouter free models](https://openrouter.ai/collections/free-models) for current limits and options.

The API route verifies the signed-in Supabase user before reading topic data or calling the provider. Topic titles, notes, and reference links are sent to OpenRouter for generation; the app does not fetch or read the linked page.

## Karma rule

Karma begins at 0. Completing a topic review, flashcard review, or reminder on or before that item&apos;s due date earns 10 points. Late completion earns no points; there is no penalty. A unique database entry prevents the same item and due date from awarding points twice.

## Project layout

- `app/` — Next.js routes, the authenticated workspace, and the AI generation API
- `components/` — landing page, dashboard, profile menu, topic library, reminders, and flashcard studio
- `lib/` — types, date/scheduling, metrics, browser storage, and Supabase client
- `supabase/schema.sql` — tables, grants, indexes, and row-level access policies

## Deployed to VERCEL
