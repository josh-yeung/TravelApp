# Tech Stack & Architecture

## Core Technologies
- **Frontend / Mobile:** React Native (0.86) with Expo SDK 57 + Expo Router
- **Styling:** NativeWind (Tailwind CSS for React Native)
- **Language:** TypeScript
- **Backend / Database:** Supabase (PostgreSQL, anonymous Auth, Edge Functions, RLS on `trips`)
- **AI / Logic:** Gemini via `supabase/functions/generate-trip` (capped 6 days × 2 spots; multi-city: region expand → geo-order → even day split → per-city Gemini + Geoapify)
- **Place validation (Brain 2):** Geoapify Geocoding + name cross-check in `generate-trip`; no Google Places
- **Starting location / Explore search:** `geocode-place` Edge Function (Geoapify autocomplete + reverse). Plan How omits `type`; Explore sends `type=city`. Client uses `expo-location` for GPS only (Plan How)
- **Explore city POIs:** `explore-city` Edge Function — Geoapify Places nearby by chip category; images: Place Details wiki → Unsplash cascade → curated placeholder
- **Images:** Unsplash Search API in `generate-trip` (+ Explore fallback) for trip cover + POIs (`UNSPLASH_ACCESS_KEY` Edge secret only). Cascade: exact place → city+category → curated category fallback
- **Maps:** Mapbox only via `@rnmapbox/maps` (trip day Streets + profile world choropleth). Custom Expo dev client required (not Expo Go). **Not using MapLibre.**

## Project Structure
app/                  (Expo Router screens: index, plan, my-trip, profile)
components/           (Reusable UI: TripCard, TripDayMap, ProfileWorldMap)
assets/geo/           (Country boundary GeoJSON for profile map shading)
lib/                  (Helpers: supabase client + AsyncStorage auth, anon session, generate-trip, trips-api, mapbox-available)
types/                (Shared contracts: trip.ts, place.ts, destination.ts)
constants/destinations.ts  (Canonical destination ids shared by Explore + Plan)
supabase/migrations/  (Postgres: trips table + RLS)
supabase/functions/   (Edge Functions: generate-trip, geocode-place, explore-city)
app.json              (Expo config — includes `@rnmapbox/maps` plugin)
package.json          (Dependencies)

## Architectural Sovereignty
- **Frontend Responsibility:** The mobile app handles UI rendering, state management, and capturing user input. It does NOT hold secret API keys.
- **Backend Responsibility:** Supabase Edge Functions handle the heavy lifting. They receive constraints from the app (with the anonymous user JWT), call Gemini to generate the itinerary, call Geoapify to validate places, fetch Unsplash photos for the cover and POIs, persist the trip under `auth.uid()`, and return the sanitized data to the app. Mapbox public token is used only for map tiles in the client.

## Error Handling Pattern
- Use standard `try/catch` blocks for asynchronous API calls.
- Always display a user-friendly fallback UI when an API call fails or times out.