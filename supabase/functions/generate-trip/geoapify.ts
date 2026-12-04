import { namesMatch } from "./name-match.ts";
import type { GeoapifyHit, LngLat } from "./types.ts";

/** Reject geocoded stops farther than this from the planned city center. */
export const MAX_STOP_DISTANCE_KM = 80;

interface GeoapifyGeocodeResult {
  place_id?: string;
  name?: string;
  formatted?: string;
  address_line1?: string;
  lat?: number;
  lon?: number;
  result_type?: string;
  rank?: { confidence?: number };
}

interface GeoapifyGeocodeResponse {
  results?: GeoapifyGeocodeResult[];
}

function toHit(result: GeoapifyGeocodeResult): GeoapifyHit | null {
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
    result.address_line1?.trim() ||
    result.formatted?.trim() ||
    "";

  return {
    placeId: result.place_id ?? "",
    name,
    formatted: result.formatted?.trim() || name,
    coordinates: [result.lon, result.lat],
    confidence: result.rank?.confidence ?? 0,
    resultType: result.result_type ?? "unknown",
  };
}

/** Great-circle distance in km between two [lng, lat] points. */
export function distanceKm(a: LngLat, b: LngLat): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const [lng1, lat1] = a;
  const [lng2, lat2] = b;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const lat1R = toRad(lat1);
  const lat2R = toRad(lat2);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1R) * Math.cos(lat2R) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

function isUsableCityCenter(center: LngLat | null | undefined): center is LngLat {
  if (!center) {
    return false;
  }
  const [lng, lat] = center;
  return (
    Number.isFinite(lng) &&
    Number.isFinite(lat) &&
    !(lng === 0 && lat === 0)
  );
}

function withinCity(
  hit: GeoapifyHit,
  cityCenter: LngLat | null | undefined,
  geminiName: string
): boolean {
  if (!isUsableCityCenter(cityCenter)) {
    return true;
  }
  const km = distanceKm(cityCenter, hit.coordinates);
  if (km <= MAX_STOP_DISTANCE_KM) {
    return true;
  }
  console.error(
    `Geoapify rejected "${geminiName}" (${hit.formatted}): ${km.toFixed(0)}km from city center (max ${MAX_STOP_DISTANCE_KM}km)`
  );
  return false;
}

export async function geocodeText(
  apiKey: string,
  text: string
): Promise<GeoapifyHit | null> {
  const url = new URL("https://api.geoapify.com/v1/geocode/search");
  url.searchParams.set("text", text);
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("apiKey", apiKey);

  const response = await fetch(url);
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Geoapify geocode failed (${response.status}): ${body}`);
  }

  const data = (await response.json()) as GeoapifyGeocodeResponse;
  const first = data.results?.[0];
  return first ? toHit(first) : null;
}

/**
 * Slim Brain 2: one primary geocode on "name, city".
 * Optional single address retry only if name lookup fails the name check.
 * Hits far from cityCenter are rejected (stops cuisine→wrong-country snaps).
 */
export async function resolveStop(
  apiKey: string,
  geminiName: string,
  address: string | null,
  cityLabel: string,
  cityCenter?: LngLat | null
): Promise<GeoapifyHit | null> {
  const city = cityLabel.trim();
  const nameQuery = `${geminiName.trim()}, ${city}`;

  const byName = await geocodeText(apiKey, nameQuery);
  if (
    byName &&
    byName.confidence >= 0.3 &&
    namesMatch(geminiName, byName.name || byName.formatted) &&
    withinCity(byName, cityCenter, geminiName)
  ) {
    return byName;
  }

  if (address && address.trim().length > 0) {
    const addrQuery = address.includes(city)
      ? address.trim()
      : `${address.trim()}, ${city}`;
    const byAddress = await geocodeText(apiKey, addrQuery);
    if (
      byAddress &&
      byAddress.confidence >= 0.35 &&
      namesMatch(geminiName, byAddress.name || byAddress.formatted) &&
      withinCity(byAddress, cityCenter, geminiName)
    ) {
      return byAddress;
    }
  }

  return null;
}

export async function geocodeCityCenter(
  apiKey: string,
  cityLabel: string
): Promise<LngLat> {
  const hit = await geocodeText(apiKey, cityLabel);
  if (hit) {
    return hit.coordinates;
  }
  return [0, 0];
}
