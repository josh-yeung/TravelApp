# generate-trip (Two-Brain, Edge-slim)

1. **Gemini** (`gemini-2.5-flash-lite`) drafts a short itinerary.
2. **Geoapify** geocodes `name, city` (address retry only if needed), name cross-check, concurrency 3.
3. Returns `{ trip, geo, meta }` (no DB write yet).

**MVP caps (avoid IDLE_TIMEOUT / WORKER_RESOURCE_LIMIT):** max **3 days**, **2 spots/day**, **6 stops** total. Longer requests are clamped.

## Secrets

```bash
npx supabase secrets set GEMINI_API_KEY=your-key GEOAPIFY_API_KEY=your-key
```

For local serve, also put them in `supabase/.env` or pass via the CLI docs for local secrets.

## Test locally

```bash
npx supabase functions serve generate-trip --env-file supabase/.env.local
```

```bash
curl -i -X POST "http://127.0.0.1:54321/functions/v1/generate-trip" \
  -H "Authorization: Bearer $EXPO_PUBLIC_SUPABASE_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d "{\"destinations\":[\"Paris\"],\"startDate\":\"2026-04-05\",\"endDate\":\"2026-04-07\",\"startingLocation\":\"CDG\",\"transitIds\":[\"metro\",\"walk\"],\"accommodationIds\":[\"hotel\"],\"budget\":1500,\"pacingId\":\"balanced\",\"spotsPerDay\":3}"
```
