import {
  MAX_REGION_CITIES,
  MAX_TOTAL_STOPS,
  countInclusiveDays,
} from "./limits.ts";
import {
  isKnownRegion,
  regionFallbackCities,
} from "./regions.ts";
import { evenSplitCityDays } from "./split.ts";
import type {
  GeminiDraftItinerary,
  GeminiDraftStop,
  GenerateTripRequest,
} from "./types.ts";

/** Lighter model = less memory / faster on free Edge workers. */
const GEMINI_MODEL = "gemini-3.5-flash-lite";

const CITY_DRAFT_MAX_TOKENS = 2048;
const LIGHT_JSON_MAX_TOKENS = 1024;

/** Cuisine/dining prefs as food style — never as a destination country. */
function foodPreferencesLine(request: GenerateTripRequest): string {
  const cuisines = (request.cuisines ?? [])
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 3);
  const styles = (request.diningStyles ?? [])
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);
  const parts: string[] = [];
  if (cuisines.length > 0) {
    parts.push(`cuisines: ${cuisines.join(", ")}`);
  }
  if (styles.length > 0) {
    parts.push(`dining styles: ${styles.join(", ")}`);
  }
  return parts.length > 0 ? parts.join("; ") : "any local food";
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return trimmed;
  }
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const startObj = trimmed.indexOf("{");
  const startArr = trimmed.indexOf("[");
  const start =
    startObj >= 0 && (startArr < 0 || startObj < startArr)
      ? startObj
      : startArr;
  if (start < 0) {
    return trimmed;
  }
  const closer = trimmed[start] === "[" ? "]" : "}";
  const end = trimmed.lastIndexOf(closer);
  if (end > start) {
    return trimmed.slice(start, end + 1);
  }
  return trimmed;
}

async function callGeminiJson(
  apiKey: string,
  prompt: string,
  maxOutputTokens: number
): Promise<unknown> {
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent` +
    `?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Gemini request failed (${response.status}): ${body}`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const text = payload.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new Error("Gemini returned an empty response");
  }

  try {
    return JSON.parse(extractJsonText(text));
  } catch {
    throw new Error("Gemini returned invalid JSON");
  }
}

function cityNamesFromArray(raw: unknown[]): string[] {
  const names: string[] = [];
  for (const item of raw) {
    if (typeof item === "string" && item.trim()) {
      names.push(item.trim());
      continue;
    }
    if (item && typeof item === "object") {
      const name = (item as Record<string, unknown>).name;
      if (typeof name === "string" && name.trim()) {
        names.push(name.trim());
      }
    }
  }
  return names;
}

function parseCityNameList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return cityNamesFromArray(value);
  }
  if (!value || typeof value !== "object") {
    return [];
  }
  const raw = (value as Record<string, unknown>).cities;
  if (!Array.isArray(raw)) {
    return [];
  }
  return cityNamesFromArray(raw);
}

function dedupeCities(cities: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const city of cities) {
    const key = city.trim().toLowerCase();
    if (!key || seen.has(key)) {
      continue;
    }
    seen.add(key);
    out.push(city.trim());
  }
  return out;
}

/** Ask Gemini for the best cities inside a region, in visit order. */
export async function expandRegionToCities(
  apiKey: string,
  region: string,
  cityCount: number,
  request: GenerateTripRequest
): Promise<string[]> {
  const count = Math.max(1, Math.min(cityCount, MAX_REGION_CITIES));
  const prompt = `Travel planner. Return ONLY compact JSON (no markdown).

Region: ${region}
Pick exactly ${count} distinct real cities that form a logistically sound route.
Start near traveler origin when sensible: ${request.startingLocation}
Budget vibe USD: ${request.budget}
Food preferences (optional bias for foodie cities INSIDE ${region} only — cuisine is food style, NOT a country to visit): ${foodPreferencesLine(request)}
Trip days available for this region share: about ${count} city stops max.

Schema:
{"cities":[{"name":"string","reason":"short"}]}

Rules: real cities only; every city must be geographically inside ${region}; never pick cities in other regions/countries because of cuisine (e.g. "French" does NOT mean France); order by sensible travel geography (minimize backtracking); no duplicates.`;

  try {
    const parsed = await callGeminiJson(apiKey, prompt, LIGHT_JSON_MAX_TOKENS);
    const cities = dedupeCities(parseCityNameList(parsed)).slice(0, count);
    if (cities.length > 0) {
      return cities;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    console.error(`Region expand failed for "${region}":`, message);
  }

  return regionFallbackCities(region, count);
}

/** Reorder cities for a sensible geographic route from the traveler's origin. */
export async function orderCitiesForTravel(
  apiKey: string,
  cities: string[],
  startingLocation: string
): Promise<string[]> {
  if (cities.length <= 1) {
    return cities;
  }

  const prompt = `Travel logistics. Return ONLY compact JSON (no markdown).

Traveler starts near: ${startingLocation}
Cities to visit (unordered): ${cities.join(", ")}

Reorder ALL of these exact cities into the most sensible geographic visit order (minimize backtracking / long zig-zags). Do not add or remove cities.

Schema:
{"cities":["City A","City B"]}`;

  try {
    const parsed = await callGeminiJson(apiKey, prompt, LIGHT_JSON_MAX_TOKENS);
    const ordered = dedupeCities(parseCityNameList(parsed));
    const wanted = new Set(cities.map((c) => c.toLowerCase()));
    const filtered = ordered.filter((c) => wanted.has(c.toLowerCase()));
    // Preserve any cities Gemini dropped, in original relative order.
    for (const city of cities) {
      if (!filtered.some((c) => c.toLowerCase() === city.toLowerCase())) {
        filtered.push(city);
      }
    }
    if (filtered.length === cities.length) {
      return filtered;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    console.error("City geo-order failed:", message);
  }

  return cities;
}

/**
 * Resolve wizard destinations into concrete cities:
 * regions → Gemini expansion (+ fallback), cities kept as-is,
 * then geo-ordered as one route.
 */
export async function resolvePlanningCities(
  apiKey: string,
  request: GenerateTripRequest
): Promise<string[]> {
  const dayCount = countInclusiveDays(request.startDate, request.endDate);
  const destinations = request.destinations
    .map((d) => d.trim())
    .filter(Boolean);

  if (destinations.length === 0) {
    return ["city"];
  }

  const expanded: string[] = [];

  for (const dest of destinations) {
    if (isKnownRegion(dest)) {
      const share = Math.max(
        1,
        Math.min(
          MAX_REGION_CITIES,
          Math.ceil(dayCount / destinations.length)
        )
      );
      const cities = await expandRegionToCities(apiKey, dest, share, request);
      expanded.push(...cities);
    } else {
      expanded.push(dest);
    }
  }

  let cities = dedupeCities(expanded).slice(0, dayCount);
  if (cities.length === 0) {
    cities = [destinations[0] ?? "city"];
  }

  if (cities.length > 1) {
    cities = await orderCitiesForTravel(
      apiKey,
      cities,
      request.startingLocation
    );
  }

  return cities;
}

/**
 * Coerce one Gemini stop into our draft shape.
 * Accepts day as number or numeric string; missing address → null.
 * Returns null (and logs) when the stop is unusable.
 */
function normalizeDraftStop(
  raw: unknown,
  index: number,
  city: string,
  dayCount: number,
  globalDayStart: number
): GeminiDraftStop | null {
  if (!raw || typeof raw !== "object") {
    console.error(
      `Dropped stop #${index} in ${city}: not an object`
    );
    return null;
  }

  const s = raw as Record<string, unknown>;

  if (typeof s.name !== "string" || s.name.trim().length === 0) {
    console.error(
      `Dropped stop #${index} in ${city}: missing/invalid name`
    );
    return null;
  }

  if (typeof s.category !== "string" || s.category.trim().length === 0) {
    console.error(
      `Dropped stop #${index} in ${city} ("${s.name}"): missing/invalid category`
    );
    return null;
  }

  let address: string | null = null;
  if (typeof s.address === "string") {
    address = s.address;
  } else if (s.address === null || s.address === undefined) {
    address = null;
  } else {
    console.error(
      `Dropped stop #${index} in ${city} ("${s.name}"): address must be string|null`
    );
    return null;
  }

  const dayNum =
    typeof s.day === "number"
      ? s.day
      : typeof s.day === "string"
        ? Number(s.day.trim())
        : NaN;
  if (!Number.isFinite(dayNum)) {
    console.error(
      `Dropped stop #${index} in ${city} ("${s.name}"): day must be a number (got ${typeof s.day})`
    );
    return null;
  }

  const localDay = Math.min(Math.max(1, Math.floor(dayNum)), dayCount);
  const approxTime =
    typeof s.approxTime === "string" ? s.approxTime : undefined;

  return {
    name: s.name.trim(),
    address,
    category: s.category.trim(),
    approxTime,
    day: globalDayStart + localDay - 1,
    city,
  };
}

/** Keep good stops; drop bad ones. Empty array if none usable. */
function normalizeStops(
  stopsRaw: unknown,
  city: string,
  dayCount: number,
  globalDayStart: number,
  segmentCap: number
): GeminiDraftStop[] {
  if (!Array.isArray(stopsRaw)) {
    console.error(
      `Gemini stops for ${city} was not an array (got ${typeof stopsRaw})`
    );
    return [];
  }

  const out: GeminiDraftStop[] = [];
  for (let i = 0; i < stopsRaw.length; i += 1) {
    if (out.length >= segmentCap) {
      break;
    }
    const stop = normalizeDraftStop(
      stopsRaw[i],
      i,
      city,
      dayCount,
      globalDayStart
    );
    if (stop) {
      out.push(stop);
    }
  }
  return out;
}

function buildCityPrompt(
  request: GenerateTripRequest,
  city: string,
  dayCount: number
): string {
  const totalStops = Math.min(dayCount * request.spotsPerDay, MAX_TOTAL_STOPS);

  return `Travel planner. Return ONLY compact JSON (no markdown).

City: ${city}
Segment days: ${dayCount} (use day numbers 1..${dayCount} only for THIS city)
Spots/day: ${request.spotsPerDay} (max ${totalStops} stops total for this city)
Budget vibe USD: ${request.budget}
Food preferences (restaurants/cafes ONLY — cuisine is food style in this city, NOT a country to visit): ${foodPreferencesLine(request)}

Schema:
{"destinationLabel":"string","stops":[{"name":"string","address":"string|null","category":"string","day":1,"approxTime":"10:00"}]}

Rules: every stop must be a real place physically located in ${city}; never suggest places in other cities or countries (e.g. "French" cuisine means French-style food in ${city}, NOT landmarks in France); short names; day 1..${dayCount} as numbers (not strings); address string or null; exactly ~${request.spotsPerDay}/day; categories Attraction|Landmark|Cafe|Museum|Park|Restaurant|Bar|Mall|Market|Beach (pick the closest match).`;
}

async function generateCitySegmentStops(
  apiKey: string,
  request: GenerateTripRequest,
  city: string,
  dayCount: number,
  globalDayStart: number
): Promise<GeminiDraftStop[]> {
  const parsed = await callGeminiJson(
    apiKey,
    buildCityPrompt(request, city, dayCount),
    CITY_DRAFT_MAX_TOKENS
  );

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`Gemini city draft for ${city} was not an object`);
  }

  const segmentCap = Math.min(dayCount * request.spotsPerDay, MAX_TOTAL_STOPS);
  const stops = normalizeStops(
    (parsed as Record<string, unknown>).stops,
    city,
    dayCount,
    globalDayStart,
    segmentCap
  );

  if (stops.length === 0) {
    throw new Error(`Gemini city draft for ${city} had no usable stops`);
  }

  return stops;
}

/** One attempt + one retry if the city draft yields nothing usable. */
async function generateCitySegmentStopsWithRetry(
  apiKey: string,
  request: GenerateTripRequest,
  city: string,
  dayCount: number,
  globalDayStart: number
): Promise<GeminiDraftStop[]> {
  try {
    return await generateCitySegmentStops(
      apiKey,
      request,
      city,
      dayCount,
      globalDayStart
    );
  } catch (firstError) {
    const firstMessage =
      firstError instanceof Error ? firstError.message : "unknown";
    console.error(
      `Gemini segment attempt 1 failed for "${city}":`,
      firstMessage,
      "— retrying once"
    );
    return generateCitySegmentStops(
      apiKey,
      request,
      city,
      dayCount,
      globalDayStart
    );
  }
}

/**
 * Multi-city Brain 1: expand regions, geo-order cities, even-split days,
 * then draft stops per city and merge into one itinerary.
 */
export async function generateDraftItinerary(
  apiKey: string,
  request: GenerateTripRequest
): Promise<{
  draft: GeminiDraftItinerary;
  cities: string[];
}> {
  const cities = await resolvePlanningCities(apiKey, request);
  const dayCount = countInclusiveDays(request.startDate, request.endDate);
  const segments = evenSplitCityDays(cities, dayCount);

  const allStops: GeminiDraftStop[] = [];

  for (const segment of segments) {
    try {
      const stops = await generateCitySegmentStopsWithRetry(
        apiKey,
        request,
        segment.city,
        segment.dayCount,
        segment.globalDayStart
      );
      allStops.push(...stops);
    } catch (error) {
      const message = error instanceof Error ? error.message : "unknown";
      console.error(
        `Gemini segment failed for "${segment.city}" after retry:`,
        message
      );
    }
  }

  if (allStops.length === 0) {
    throw new Error("Gemini returned no stops for any city");
  }

  const cappedStops = allStops
    .sort((a, b) => a.day - b.day)
    .slice(0, MAX_TOTAL_STOPS);

  const destinationLabel = cities.join(" & ");

  return {
    cities,
    draft: {
      title: destinationLabel,
      destinationLabel,
      startDate: request.startDate,
      endDate: request.endDate,
      stops: cappedStops,
    },
  };
}
