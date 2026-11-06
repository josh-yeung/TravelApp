# Testing & Verification Strategy

- **Local Development:** Use a **custom Expo Dev Client** for maps (`npx expo run:android` / `run:ios`). Day-to-day JS: `npm start` and open the installed TravelApp — not Expo Go (Mapbox native code is unavailable there).
- **Maps:** Confirm trip day Mapbox Streets + pins and profile world choropleth on the Dev Client.
- **Backend Verification:** Test Supabase Edge Functions locally using the Supabase CLI before deploying them.
- **API Cost Monitoring:** Watch Geoapify credit usage (Brain 2) and Mapbox MAU; Gemini via AI Studio quotas. Google Places is not in the MVP path.
- **Hallucination Checks:** Manually test edge-case destinations to ensure the "Two-Brain" system (Gemini + Geoapify name cross-check) filters out fake AI-generated places before they reach the UI.
