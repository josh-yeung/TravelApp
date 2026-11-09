# generate-trip (Two-Brain, Edge-slim)

1. **Auth** — caller must send a user JWT (anonymous session from the app).
2. **Gemini** (`gemini-2.5-flash-lite`) drafts a short itinerary.
3. **Geoapify** geocodes `name, city` (address retry only if needed), name cross-check, concurrency 3.
4. **Postgres** — inserts into `trips` under `auth.uid()` (RLS).
5. Returns `{ trip, geo, meta }`.

**MVP caps (avoid IDLE_TIMEOUT / WORKER_RESOURCE_LIMIT):** max **3 days**, **2 spots/day**, **6 stops** total. Longer requests are clamped.

## Secrets

```bash
npx supabase secrets set GEMINI_API_KEY=your-key GEOAPIFY_API_KEY=your-key
```

`SUPABASE_URL` and `SUPABASE_ANON_KEY` are provided automatically on hosted Edge Functions.

## Dashboard prerequisites

1. Authentication → Providers → enable **Anonymous**.
2. Apply migration `supabase/migrations/20261109000000_create_trips.sql` (`npx supabase db push` or SQL editor).

## Deploy

```bash
npx supabase functions deploy generate-trip
```

## Test (requires a real user JWT, not only the anon key)

Use the app Plan CTA, or sign in anonymously then pass that access token as `Authorization: Bearer <access_token>`.
