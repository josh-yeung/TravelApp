import { ensureAnonSession } from "@/lib/ensure-anon-session";
import { supabase } from "@/lib/supabase";
import type { PlaceSuggestion } from "@/types/place";

/**
 * App → Edge bridge for place lookup (Plan How starting location + Explore search).
 * Geoapify key stays on the server; client only gets suggestion labels + coords.
 */

export type GeocodeAutocompleteType =
  | "country"
  | "state"
  | "city"
  | "postcode"
  | "street"
  | "amenity"
  | "locality";

export interface SearchPlacesOptions {
  limit?: number;
  /** Forwarded to Geoapify. Explore uses "city"; Plan How omits this. */
  type?: GeocodeAutocompleteType;
}

export class GeocodePlaceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "GeocodePlaceError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isLngLat(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    typeof value[0] === "number" &&
    typeof value[1] === "number" &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1])
  );
}

function isPlaceSuggestion(value: unknown): value is PlaceSuggestion {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.placeId === "string" &&
    typeof value.formatted === "string" &&
    typeof value.name === "string" &&
    isLngLat(value.coordinates)
  );
}

function errorMessageFromBody(data: unknown): string | null {
  if (!isRecord(data) || typeof data.error !== "string") {
    return null;
  }
  return data.error;
}

async function invokeGeocodePlace(body: Record<string, unknown>): Promise<unknown> {
  await ensureAnonSession();

  const { data, error } = await supabase.functions.invoke<unknown>(
    "geocode-place",
    { body }
  );

  if (error) {
    const fromBody = errorMessageFromBody(data);
    throw new GeocodePlaceError(fromBody ?? error.message);
  }

  const fromBody = errorMessageFromBody(data);
  if (fromBody) {
    throw new GeocodePlaceError(fromBody);
  }

  return data;
}

/** Debounced callers use this for typed autocomplete. */
export async function searchPlaces(
  text: string,
  options: SearchPlacesOptions = {}
): Promise<PlaceSuggestion[]> {
  const trimmed = text.trim();
  if (trimmed.length < 2) {
    return [];
  }

  const body: Record<string, unknown> = {
    action: "autocomplete",
    text: trimmed,
    limit: options.limit ?? 6,
  };
  if (options.type) {
    body.type = options.type;
  }

  const data = await invokeGeocodePlace(body);

  if (!isRecord(data) || !Array.isArray(data.suggestions)) {
    throw new GeocodePlaceError("Unexpected autocomplete response");
  }

  return data.suggestions.filter(isPlaceSuggestion);
}

/** Plan How starting location — broad autocomplete (no type filter). */
export async function searchStartingPlaces(
  text: string,
  limit = 6
): Promise<PlaceSuggestion[]> {
  return searchPlaces(text, { limit });
}

/** Explore destination search — cities only. */
export async function searchExploreCities(
  text: string,
  limit = 6
): Promise<PlaceSuggestion[]> {
  return searchPlaces(text, { limit, type: "city" });
}

/** GPS coords → confirmed place label. */
export async function reverseStartingPlace(
  lat: number,
  lng: number
): Promise<PlaceSuggestion> {
  const data = await invokeGeocodePlace({
    action: "reverse",
    lat,
    lng,
  });

  if (!isRecord(data) || !isPlaceSuggestion(data.place)) {
    throw new GeocodePlaceError("Unexpected reverse response");
  }

  return data.place;
}
