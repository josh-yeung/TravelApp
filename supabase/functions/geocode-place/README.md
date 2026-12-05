# geocode-place

Starting-location helper for Plan How.

| Action | Body | Response |
|--------|------|----------|
| `autocomplete` | `{ "action": "autocomplete", "text": "Bos", "limit"?: 6 }` | `{ suggestions: PlaceSuggestion[] }` |
| `reverse` | `{ "action": "reverse", "lat": 42.36, "lng": -71.06 }` | `{ place: PlaceSuggestion }` |

Uses the same `GEOAPIFY_API_KEY` secret as `generate-trip`. Caller must send a user JWT (anonymous session from the app).

## Deploy

```bash
npx supabase functions deploy geocode-place
```
