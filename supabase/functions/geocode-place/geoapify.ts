/**
 * Thin Geoapify helpers for starting-location autocomplete + reverse geocode.
 * API key stays in the Edge Function — never returned to the client.
 */

export interface PlaceSuggestion {
  placeId: string;
  /** Display label for the text field (e.g. "Boston, Massachusetts, United States"). */
  formatted: string;
  name: string;
  coordinates: [number, number];
}

interface GeoapifyResult {
  place_id?: string;
  name?: string;
  formatted?: string;
  address_line1?: string;
  city?: string;
  suburb?: string;
  district?: string;
  state?: string;
  country?: string;
  lat?: number;
  lon?: number;
  result_type?: string;
}

/** Narrower than a city — neighborhoods, boroughs, streets, venues, etc. */
const SUB_CITY_RESULT_TYPES = new Set([
  "suburb",
  "district",
  "street",
  "amenity",
  "building",
  "postcode",
  "unknown",
]);

/**
 * Admin / subdivision labels that Geoapify sometimes tags as result_type=city
 * (e.g. "Tokyo 23 Wards"). Reject these for Explore destination search.
 */
const SUB_CITY_NAME_PATTERN =
  /\b(wards?|boroughs?|arrondissements?|districts?|neighborhoods?|neighbourhoods?|suburbs?|prefecture|municipality|metropolis|special\s+wards?)\b/i;

function looksLikeSubCityName(label: string): boolean {
  return SUB_CITY_NAME_PATTERN.test(label);
}

/**
 * When Explore asks for cities, keep only city-level hits.
 * Geoapify `type=city` / result_type=city can still return subdivisions.
 */
function isCityLevelResult(result: GeoapifyResult): boolean {
  const name = result.name?.trim() ?? "";
  const city = result.city?.trim() ?? "";
  const formatted = result.formatted?.trim() ?? "";

  if (
    looksLikeSubCityName(name) ||
    looksLikeSubCityName(formatted)
  ) {
    return false;
  }

  // "Tokyo 23 Wards" often has city="Tokyo" but name ≠ city — drop those.
  if (name && city && name.toLowerCase() !== city.toLowerCase()) {
    return false;
  }

  const resultType = result.result_type?.trim().toLowerCase();
  if (resultType === "city") {
    return true;
  }
  if (resultType && SUB_CITY_RESULT_TYPES.has(resultType)) {
    return false;
  }

  // No / unexpected result_type: only keep if the label is the city itself.
  if (name && city && name.toLowerCase() === city.toLowerCase()) {
    return true;
  }

  return false;
}

interface GeoapifyResponse {
  results?: GeoapifyResult[];
  features?: Array<{
    properties?: GeoapifyResult & { lat?: number; lon?: number };
  }>;
}

function toSuggestion(result: GeoapifyResult): PlaceSuggestion | null {
  if (
    typeof result.lat !== "number" ||
    typeof result.lon !== "number" ||
    !Number.isFinite(result.lat) ||
    !Number.isFinite(result.lon)
  ) {
    return null;
  }

  const name =
    result.name?.trim() ||
    result.city?.trim() ||
    result.address_line1?.trim() ||
    "";
  const formatted = result.formatted?.trim() || name;
  if (!formatted) {
    return null;
  }

  return {
    placeId: result.place_id ?? `${result.lon},${result.lat}`,
    formatted,
    name: name || formatted,
    coordinates: [result.lon, result.lat],
  };
}

function resultsFromBody(body: GeoapifyResponse): GeoapifyResult[] {
  if (Array.isArray(body.results) && body.results.length > 0) {
    return body.results;
  }
  if (Array.isArray(body.features)) {
    return body.features
      .map((feature) => feature.properties)
      .filter((props): props is GeoapifyResult => props != null);
  }
  return [];
}

/** Geoapify autocomplete `type` values we allow through from the client. */
export type GeocodeAutocompleteType =
  | "country"
  | "state"
  | "city"
  | "postcode"
  | "street"
  | "amenity"
  | "locality";

const ALLOWED_AUTOCOMPLETE_TYPES = new Set<string>([
  "country",
  "state",
  "city",
  "postcode",
  "street",
  "amenity",
  "locality",
]);

export function parseAutocompleteType(
  value: unknown
): GeocodeAutocompleteType | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim().toLowerCase();
  if (!ALLOWED_AUTOCOMPLETE_TYPES.has(trimmed)) {
    return undefined;
  }
  return trimmed as GeocodeAutocompleteType;
}

/** Autocomplete: typed query → ranked place candidates. */
export async function autocompletePlaces(
  apiKey: string,
  text: string,
  limit = 6,
  type?: GeocodeAutocompleteType
): Promise<PlaceSuggestion[]> {
  const query = text.trim();
  if (query.length < 2) {
    return [];
  }

  const requestedLimit = Math.min(Math.max(limit, 1), 10);
  // Pull extra rows when city-filtering so suburbs dropped later still leave enough.
  const fetchLimit =
    type === "city"
      ? Math.min(requestedLimit * 3, 20)
      : requestedLimit;

  const url = new URL("https://api.geoapify.com/v1/geocode/autocomplete");
  url.searchParams.set("text", query);
  url.searchParams.set("limit", String(fetchLimit));
  url.searchParams.set("format", "json");
  url.searchParams.set("apiKey", apiKey);
  // Explore passes type=city; Plan How omits type for broader starting-location matches.
  if (type) {
    url.searchParams.set("type", type);
  }

  const response = await fetch(url.toString());
  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Geoapify autocomplete failed (${response.status}): ${body}`
    );
  }

  const data = (await response.json()) as GeoapifyResponse;
  const suggestions: PlaceSuggestion[] = [];
  const seen = new Set<string>();

  for (const result of resultsFromBody(data)) {
    if (type === "city" && !isCityLevelResult(result)) {
      continue;
    }
    const suggestion = toSuggestion(result);
    if (!suggestion) {
      continue;
    }
    const key = suggestion.formatted.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    suggestions.push(suggestion);
    if (suggestions.length >= requestedLimit) {
      break;
    }
  }

  return suggestions;
}

/** Reverse: GPS lat/lng → human-readable place. */
export async function reverseGeocode(
  apiKey: string,
  lat: number,
  lng: number
): Promise<PlaceSuggestion | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new Error("Invalid coordinates");
  }

  const url = new URL("https://api.geoapify.com/v1/geocode/reverse");
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lng));
  url.searchParams.set("limit", "1");
  url.searchParams.set("format", "json");
  url.searchParams.set("apiKey", apiKey);

  const response = await fetch(url.toString());
  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `Geoapify reverse failed (${response.status}): ${body}`
    );
  }

  const data = (await response.json()) as GeoapifyResponse;
  const first = resultsFromBody(data)[0];
  return first ? toSuggestion(first) : null;
}
