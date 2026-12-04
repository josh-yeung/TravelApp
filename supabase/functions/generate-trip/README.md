# generate-trip (Two-Brain, Edge-slim)

1. **Auth** — caller must send a user JWT (anonymous session from the app).
2. **Gemini** (`gemini-2.5-flash-lite`) drafts a short itinerary.
3. **Geoapify** geocodes `name, city` (address retry only if needed), name cross-check, concurrency 3.
4. **Title** — set from wizard `destinations` joined with ` & ` (not Gemini taglines).
5. **Unsplash** — Search API for trip cover (`"{destinations} travel landmark"`) and each verified POI via cascade: `"{name} {city}"` → `"{city} {category boost}"` → curated category fallback (Attraction/Landmark, Museum, Park, Restaurant, Cafe, Bar, Mall, Market, Beach, default). Hotlinked URLs stored on `trip.image` / spot `image`.
6. **Postgres** — inserts into `trips` under `auth.uid()` (RLS).
7. Returns `{ trip, geo, meta }`.

**MVP caps (avoid IDLE_TIMEOUT / WORKER_RESOURCE_LIMIT):** max **3 days**, **2 spots/day**, **6 stops** total. Longer requests are clamped. Unsplash adds ~1 + up to 2N searches (N ≤ 6, concurrency 3), then static category images if both miss.

## Secrets

```bash
npx supabase secrets set GEMINI_API_KEY=your-key GEOAPIFY_API_KEY=your-key UNSPLASH_ACCESS_KEY=your-key
```

1. Create a free app at [Unsplash Developers](https://unsplash.com/developers) → copy the **Access Key** (Demo: 50 requests/hour; apply for Production for 1,000/hour).
2. Set the three secrets above (never `EXPO_PUBLIC_*`).
3. Redeploy the function.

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

After generate: My Trips title should be the destination name(s); cover + spot cards should show Unsplash photos when available, otherwise category-appropriate fallbacks (not one generic suitcase for every stop). Edge logs include `Unsplash POI "…" (city): tier=exact|city_category|fallback`.
