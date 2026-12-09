# explore-city

Loads Explore City POIs from Geoapify Places (no Gemini).

| Body field | Required | Notes |
|------------|----------|--------|
| `name` | yes | City display name |
| `lat` / `lng` | no | From Explore search; otherwise geocoded with `type=city` |
| `category` | no | `popular` \| `restaurants` \| `landmarks` \| `photo-spots` |

**Ranking:** Pulls a wider candidate set, drops low-value OSM types (fountains/clocks/etc.), scores UNESCO/museums/castles/monuments above “nearest random node”, then returns the top 12. Geoapify itself only sorts by distance.

**Images (hybrid D):** Place Details `wiki_and_media.image` → Unsplash cascade → curated placeholder URL.

Secrets: `GEOAPIFY_API_KEY` (required), `UNSPLASH_ACCESS_KEY` (recommended). Caller must send a user JWT.

## Deploy

```bash
npx supabase functions deploy explore-city
```
