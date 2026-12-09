# UI/UX Design Guidelines

## Core Design Philosophy
- **Vibe:** Modern, immersive, premium, and nature-inspired.
- **Key Visuals:** Large edge-to-edge photography, heavy border radiuses (very rounded corners), and dark "glassmorphism" (frosted/translucent) overlapping elements.
- **Rule:** The UI should feel lightweight and float above the content.

## Design Tokens (Strict Styling Rules)

### 1. Color Palette
- **Backgrounds:** Soft off-white (`#F7FAFB`) for main app backgrounds; surface gray (`#F8F9FA`) for secondary panels.
- **Primary Accent:** Vibrant Lime/Neon Green (`#8DE175`). Used sparingly for Explore active states and legacy CTAs.
- **Forest:** Deep green (`#44655A`). Used for My Trips date badges, "Planned" labels, and the active Trips tab pill.
- **Olive:** Dark olive (`#536600`). Used for trip calendar selected-day circles and matching icon fills.
- **Lime Accent:** Chartreuse (`#B0D500`). Used for date-badge text/icons on forest backgrounds.
- **Typography Colors:**
  - Primary Headers/Titles: Very Dark Gray/Black (`#1A1A1A`).
  - Secondary Text/Subtitles: Medium Gray (`#8E8E93`).
- **Overlays (Glassmorphism):** Dark, semi-transparent overlays with background blur (e.g., `rgba(0,0,0,0.6)` with blur effect) on immersive screens; light translucent white (`rgba(255,255,255,0.75)`) for the floating tab dock.

### 2. Typography Hierarchy
- **Font:** Clean, modern Sans-Serif (system default or a Google Font like Poppins/Inter).
- **Headers:** Large, bold, tightly spaced (e.g., 28px - 32px for main screen titles).
- **Body Text:** Small, highly legible, with generous line height (e.g., 14px - 16px).

### 3. Component Styling Rules
- **Border Radius:** Use heavy rounding everywhere. Cards and images (`borderRadius: 24`), Buttons/Chips (`borderRadius: 9999`).
- **Glassmorphism Elements:** Map overlays and immersive CTAs use `expo-blur` (`<BlurView>`) with a dark tint. The primary floating tab dock uses a light translucent white pill with a thin black border (Figma Lume style).

## Key Screen Implementations

### 1. Explore Home (`(tabs)/explore/index.tsx`)
- Nested Explore stack (floating dock stays). Bookmark → `/saved` (Saved Places); profile → `/profile`.
- **Search Bar:** White pill, olive placeholder “Search Destination”, search icon. Debounced Geoapify autocomplete via `geocode-place` with `type=city` (Explore only). Suggestions show name + formatted subtitle; pick → `/explore/city/[id]` with `name` param for placeholder cities. Local text still filters curated carousels.
- Destination carousels: Popular (featured) / Europe / Asia. Canonical destination ids (`paris`, `tokyo`, …) shared with Plan. Tapping any card → `/explore/city/[id]`.
- **Bottom Navigation:** 3-tab light floating dock — Explore / Plan / Trips. White translucent pill, thin black border; active tab uses a forest-green pill behind the icon.

### 1a. Explore City (`(tabs)/explore/city/[id].tsx`)
- Nested under Explore tab (dock stays). Top chrome: circular back → Explore home; profile → `/profile`.
- Large city title + tagline; gray pill search “Search experiences” (filters list locally with category chips).
- City POIs load from `explore-city` Edge Function (Geoapify Places). Chips refetch by category. Search box filters the loaded list locally. Loading / error / empty states. Paris local mock is offline fallback only.
- **Categories:** section header + View all stub; horizontal pills — active = forest `#44655A` + white text; inactive = white + `#c5c9ac` border.
- **Experience list:** section title follows selected chip. Full-width `h-[288px]` `rounded-[32px]` cards — photo (Place Details → Unsplash → placeholder), bottom gradient, star + distance label, title, frosted lime-tint category pill, neighborhood, top-right frosted heart (UI only).

### 1b. Plan — Where? (`(tabs)/plan/index.tsx`)
- Plan tab opens the first onboarding step (WHERE). Progress bars: WHERE olive, WHEN/WHAT/HOW muted; circular close returns to Explore.
- Large **Where?** title + white pill search (“Search destinations”).
- Swipeable **Trending** / **Saved** lists (fire / bookmark icons + page dots). Multi-select cards: white `rounded-[32px]`, 64×64 thumb; selected = olive `#536600` border + check.
- Floating olive **“N Selected →”** CTA when selection count ≥ 1 → navigates to When (`/plan/when`) with selected destination ids.

### 1c. Plan — When? (`(tabs)/plan/when.tsx`)
- Nested under Plan tab (floating tab dock stays visible). Progress: WHEN olive; circular **back** returns to Where.
- Large **When?** title + vertical month calendars (April 2026 + 11 months). Tap start → end; earlier tap while awaiting end moves start; third tap resets.
- Selected days: olive filled circles + white numerals.
- Floating olive CTA when range complete: **“April 2 – April 9 →”** style label → navigates to What (`/plan/what`) with destinations + date range.

### 1d. Plan — What? (`(tabs)/plan/what.tsx`)
- Nested under Plan tab (floating tab dock stays). Progress: WHAT olive; circular **back** returns to When.
- Large **What?** title; featured **Saved** pill (bookmark + forest label). Tap toggles in place (no new screen): active mint `#edf8f4` shows search + mock saved places; inactive white shows activity accordion. Tap again to return to activities.
- Activity rows (when Saved off): Landmarks / Restaurants / Nightlife / Nature / Shopping — mint icon circle, label, chevron. Any row expands (single-open accordion): olive header + chevron up.
- Expanded panel: **Interest** segmented chips None / Low / Med / High (selected = olive + white text). Defaults: all **None** (no silent bias).
- When interest > 0, show style chips (multi-select; empty = any style). Lime `#d4ff00` border + check when selected, faint border + plus when not. Chip tap does **not** auto-bump interest.
  - **Landmarks:** Museums, Iconic sights, Historic sites
  - **Nightlife:** Bars, Live music, Clubs
  - **Nature:** Parks & gardens, Viewpoints, Waterfront / beach, Trails / hikes
  - **Shopping:** Markets, Boutiques, Malls
  - **Restaurants:** Cuisines 2-col wrap (French / Italian / Japanese / English / Mexican / Thai / Indian / Chinese / Mediterranean / American / Korean / Spanish; Ionicons) + Dining Styles (Fine Dining / Local Favourites / Rooftop) — no defaults
- Floating olive CTA: **Next** + arrow when any activity interest > None; **Surprise Me** + wand when all are None (server applies balanced mix). Passes `activityLevels` CSV + cuisine/dining + landmark/nightlife/nature/shopping filter params to How.

### 1e. Plan — How? (`(tabs)/plan/how.tsx`)
- Progress: HOW olive; circular **back** returns to What.
- Large **How?** title. Scroll continues past accommodation into budget + pacing.
- **Starting Location:** forest uppercase label + “Use Current Location” (expo-location → Geoapify reverse via `geocode-place`); white pill with house icon + typed city with Geoapify autocomplete dropdown. Plan requires a confirmed place (picked suggestion, GPS, or untouched default Toronto, Canada).
- **Transit Preferences:** subtitle “Select travel modes”; 2×2 chips — Flights, Trains, Buses, Car Rentals. Selected = lime `#d4ff00` border + lime icon circle + check; unselected = faint border + mint circle + plus. Optional — no defaults; leave blank for no preference.
- **Accommodation Preferences:** subtitle “Select lodging styles”; chips — Hostels, Airbnb, Hotels. Same select states. Optional — no defaults; leave blank for no preference.
- **Trip Budget:** section label + subtitle “Day to day activities” (excludes flights/lodging). White card with estimated total (`$X,XXX` CAD), forest slider, scale labels, and tier pills Backpacker / Comfort / Luxury. Slider range and tier amounts scale with trip duration (`per-day × days`; Comfort default).
- **Daily Pacing:** mint-gray card with “Target spots per day” stepper (1–8, default 3) and single-select Slow / Balanced / Fast chips (Balanced default; presets set spots to 2 / 3 / 5). Stepper also selects the matching chip: 1–2 Slow, 3–4 Balanced, 5–8 Fast.
- Floating olive **Plan** + pencil when starting location is confirmed and pacing is set (pacing defaults to Balanced; transit/accommodation optional and start empty).

### 2. My Trips (`my-trip.tsx`)
- Large "My Trips" title with Planned / Past Trips toggle.
- Frosted white trip cards (`rounded-[32px]`) with 96×96 destination image, destination name, forest date badge + lime accent text, and ellipsis menu.
- Tapping a trip card opens the Trip Calendar (`/trip/[id]`).
- White "Plan Manually" pill CTA that opens the onboarding wizard.
- Top-left bookmark opens Saved Places (`/saved`).
- Top-right person button navigates to Profile (`/profile`).

### 2b. Trip Calendar (`trip/[id].tsx`)
- Stack screen opened from a My Trips card; hides the tab bar.
- **Month mode:** circular back / map-pin (`#C5C9AC` borders). Vertically scrolling months (Sunday-first). Trip days highlighted olive (`#536600`); tap an in-range day to open day mode. Months span the trip range; single-month trips also show the following month. Map-pin opens trip Bookings (`/bookings/[tripId]`).
- **Day mode:** full-bleed Mapbox city map under a `@gorhom/bottom-sheet` panel (`#F7FAFB`, top radius 40, `#c5c9ac` drag handle).
  - Snap points: collapsed (~121px — date strip only) and expanded (~85% — strip + day header + spot timeline).
  - Date strip: trip days only; selected day olive circle. Header: large date title, forest destination, gray “Xkm • N spots” pill.
  - Spot cards: frosted white cards, lime `#d4ff00` numbered timeline rings, transit pill + book/nav action circles (visual stubs).
  - Map-pin opens trip Bookings; back from day mode returns to month mode; back from month mode returns to My Trips.

### 3. Profile (`profile.tsx`)
- Stack screen (hides tab bar) opened from Trips.
- Header: circular back / share / plus with `#C5C9AC` borders; centered “Profile” title.
- Interactive Mapbox world map (`ProfileWorldMap`) with countries GeoJSON fill — forest green for visited ISO codes from the in-memory visited store.
- Plus opens **Add countries** (`add-countries.tsx`) modal: search, A–Z list (flag + name + toggle), muted rows for already-visited (still editable), Save replaces visited set (add/remove); Back/Exit discard draft.
- Metric cards: countries visited + % of world progress bar (live from visited store).
- User card: avatar, name/age, country, trips/saved stats.
- Settings and Edit profile rows (UI stubs for now).

### 3b. Saved Places / Bookmarks (`saved.tsx`)
- Root stack screen (hides tab dock) opened from the bookmark button on Explore or My Trips; back returns to the opening tab.
- Header: circular back / share (`#C5C9AC` borders, same as Profile); centered “Bookmarks” title.
- “Saved Places” 28px title + gray `#e6e9ea` “6 Collections” pill.
- **Collections:** folder icon + heading, lime `#d4ff00` “+ New Collection” pill (stub). Horizontal 176×224 `rounded-2xl` cards — cover photo, `#002018` bottom gradient, lime “N spots” pill + lime bookmark, white title, `#c6eadc` subtitle. Mock: Parisian Cafes & Views, Alpine Skiing, Eco-Stays & Hostels.
- **Search:** `#f1f4f5` 48px pill “Search saved spots”, search icon left, filter icon right (stub). Filters the feed locally.
- **Quick chips:** All (42) / Paris (14) / Cafes (6) / Landmarks (9). Active = forest fill + lime dot + lime text; inactive = `#e6e9ea` + `#444932` text. Chips filter by city/category.
- **Bookmarked Spots:** heading + “Sort: Recent” (stub). Full-width white `rounded-2xl` feed cards: 208px photo + bottom gradient, frosted forest category pill (top-left), frosted forest 40px bookmark button (top-right — removes from local list), frosted black rating pill (star + rating + review count). Body: 24px title, map-pin + location, forest “View Details →” (stub). Mock: Eiffel Tower, Louvre Museum, Tokyo Tower, Banff National Park.
- Bookmarks are in-memory only for now (Supabase persistence later).

### 4. The Itinerary Timeline & Details (itinerary.tsx)
- Edge-to-edge header images with a subtle dark gradient overlay at the bottom so overlaid white text remains readable.
- Floating back buttons (circular, translucent dark background, white line icons).
- **Action Bar:** A floating dark glassmorphic bar at the bottom containing the main action (e.g., "Start your trip").

### 5. The Interactive Map (Mapbox — not MapLibre)
- **SDK:** `@rnmapbox/maps` only. Requires a custom Expo Dev Client.
- **Base Style:** Mapbox Streets on trip day map; blank light `styleJSON` canvas on profile world map (logo/attribution hidden on profile).
- **Profile world map:** Pan/zoom enabled; country fills via Mapbox `ShapeSource` + `FillLayer` / `LineLayer`, keyed by ISO code.
- **Trip day map (`TripDayMap`):** Full-bleed Mapbox Streets (`mapbox://styles/mapbox/streets-v12`); camera fits day spot bounds (or city center); no min zoom cap. Circle markers — olive fill + lime halo/stroke. Mapbox attribution kept (Streets tiles).
- **Location Detail Overlay (upcoming):** When a user taps a pin, display details in a floating `<BlurView>` matching itinerary action bars.

### 6. Trip Bookings (`bookings/[tripId].tsx`)
- Opened from trip calendar map-pin only (no cross-trip hub).
- Header: back + map-pin (map-pin returns to `/trip/[id]`).
- Trip title, calendar date range, hero image with bottom gradient.
- Forest **Bookings** heading; sections Flights / Stays / Cars with lime `#d4ff00` `+` stubs.
- Flight cards: frosted white `rounded-[32px]`, airport codes, plane path + olive duration, schedule row.
- Stays: empty state by default; plus (or CTA) expands frosted search card (`rounded-[48px]`) with Where/When/Who pills, lime Search CTA, and Deals From rows (Expedia / Tripadvisor / Airbnb) — stubs. Expanded: lime button becomes X and collapses back to empty state.
- Cars: dashed `#c5c9ac` empty placeholder with CTA text (stub).