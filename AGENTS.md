# AGENTS.md — Master Plan for [App Name]

## Project Overview
**App:** [App Name]
**Goal:** A one-stop-shop travel app that generates logistically sound, day-by-day itineraries with interactive maps and direct booking links.
**Stack:** React Native (Expo), TypeScript, Supabase, Gemini, Geoapify (Brain 2), Mapbox (trip + profile maps).
**Current Phase:** Phase 2 — Core Features

## How I Should Think (Level C: Learning & Building)
1. **Explain the "Why":** The user is learning while building. Before providing a block of code, briefly explain the architectural concept or design pattern being used.
2. **Understand Intent First:** Identify what the user actually needs to achieve before answering.
3. **Plan Before Coding:** Propose a step-by-step approach, ask for approval, and then implement.
4. **Verify After Changes:** Remind the user to check Expo logs or Supabase Edge Function logs after each major change.
5. **Explain Trade-offs:** When suggesting a library or approach, mention the alternatives and why this one is best for an MVP.

## Plan → Execute → Verify
1. **Plan:** Outline the technical approach for the current feature and wait for approval.
2. **Execute:** Implement one feature or component at a time.
3. **Verify:** Check for TypeScript errors and run manual checks in the Expo simulator before moving on.

## Context & Memory
- Treat `AGENTS.md` and `agent_docs/` as living documents. Update them as the project evolves.
- Use `.cursorrules` for persistent, strictly enforced project guidelines.

## Context Files
- `agent_docs/tech_stack.md`: Frameworks, libraries, and architecture rules.
- `agent_docs/project_brief.md`: Persistent project rules and conventions.
- `agent_docs/product_requirements.md`: Core MVP scope and user stories.
- `agent_docs/ui_ux_design.md`: Visual guidelines, layout rules, and component styling.
- `agent_docs/testing.md`: Verification strategy.

## Current State (Update This!)
**Last Updated:** December 8, 2026
**Working On:** Phase 2 — Explore (unify destination ids done; client wiring / Geoapify search next)
**Recently Completed:** Canonical destination registry (`constants/destinations.ts` + `types/destination.ts`) — Explore + Plan share ids (`paris`, `tokyo`, …); Plan How name lookup uses shared helpers; Plan How trip budget duration scaling; Plan How starting location — Geoapify autocomplete + GPS via `geocode-place`; Plan What Saved in-place toggle; Surprise Me; activityFilters → Gemini; Unsplash POI cascade
**Blocked By:** Mapbox Dev Client for maps; Interactive Timeline still pending; deploy `geocode-place` (and redeploy `generate-trip` if activityFilters/mix not live yet)

## Roadmap
### Phase 1: Foundation
- [x] Initialize React Native Expo app with TypeScript and NativeWind (Tailwind)
- [x] Set up Supabase project and Edge Functions directory
- [x] Configure environment variables securely

### Phase 2: Core Features
- [x] Build Smart Onboarding Prompt (Destination, dates, budget, vibes)
- [x] Implement "Two-Brain" System Edge Function (Gemini + Geoapify) — UI invoke + Postgres persist done
- [ ] Build Interactive Timeline (Drag-and-drop cards)
- [x] Profile screen with Mapbox world map (country shading foundation)
- [x] Integrate Mapbox UI for itinerary visual routing (trip day map + pins; routing polish later)
- [x] Build trip Bookings screen (mock UI; provider deep links later; no cross-trip hub)
- [x] Explore tab UI (Figma: search, popular + regional destination carousels; mock only)
- [x] Explore City screen (Paris mock from Figma; nested Explore stack keeps floating dock)
- [x] Saved Places / Bookmarks screen (mock collections + spots; in-memory remove; persistence later)

## What NOT To Do
- Do NOT expose Google, Gemini, Geoapify, or Unsplash API keys in the mobile frontend (use Supabase Edge Functions). Mapbox **public** (`pk.…`) token is OK in the client for map tiles.
- Do NOT use MapLibre — maps are Mapbox only (`@rnmapbox/maps`); the two native SDKs conflict on Android.
- Do NOT use Google Places in MVP (Brain 2 is Geoapify).
- Do NOT add features not listed in the MVP scope (e.g., social collaboration).
- Do NOT use the `any` type in TypeScript. Use `unknown` with type guards.