# geocode-place

Place lookup for Plan How (starting location) and Explore (destination search).

| Action | Body | Response |
|--------|------|----------|
| `autocomplete` | `{ "action": "autocomplete", "text": "Bos", "limit"?: 6, "type"?: "city" }` | `{ suggestions: PlaceSuggestion[] }` |
| `reverse` | `{ "action": "reverse", "lat": 42.36, "lng": -71.06 }` | `{ place: PlaceSuggestion }` |

- **Plan How** omits `type` (broader matches).
- **Explore** sends `type: "city"` so suggestions stay city-level. The Edge Function also drops: (1) non-city `result_type`s, (2) names like “wards/borough/district…”, (3) rows where `name` ≠ `city` (e.g. “Tokyo 23 Wards” with `city: "Tokyo"`).
- Allowed `type` values: `country`, `state`, `city`, `postcode`, `street`, `amenity`, `locality`.

Uses the same `GEOAPIFY_API_KEY` secret as `generate-trip`. Caller must send a user JWT (anonymous session from the app).

## Deploy

```bash
npx supabase functions deploy geocode-place
```

Redeploy after pulling the optional `type` support so Explore city search works in production.
