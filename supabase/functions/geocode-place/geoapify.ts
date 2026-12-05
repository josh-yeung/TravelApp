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
  state?: string;
  country?: string;
  lat?: number;
  lon?: number;
  result_type?: string;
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

/** Autocomplete: typed query → ranked place candidates. */
export async function autocompletePlaces(
  apiKey: string,
  text: string,
  limit = 6
): Promise<PlaceSuggestion[]> {
  const query = text.trim();
  if (query.length < 2) {
    return [];
  }

  const url = new URL("https://api.geoapify.com/v1/geocode/autocomplete");
  url.searchParams.set("text", query);
  url.searchParams.set("limit", String(Math.min(Math.max(limit, 1), 10)));
  url.searchParams.set("format", "json");
  url.searchParams.set("apiKey", apiKey);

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
