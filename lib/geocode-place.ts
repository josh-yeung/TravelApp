import { ensureAnonSession } from "@/lib/ensure-anon-session";
import { supabase } from "@/lib/supabase";
import type { PlaceSuggestion } from "@/types/place";

/**
 * App → Edge bridge for Plan How starting location.
 * Geoapify key stays on the server; client only gets suggestion labels + coords.
 */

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
export async function searchStartingPlaces(
  text: string,
  limit = 6
): Promise<PlaceSuggestion[]> {
  const trimmed = text.trim();
  if (trimmed.length < 2) {
    return [];
  }

  const data = await invokeGeocodePlace({
    action: "autocomplete",
    text: trimmed,
    limit,
  });

  if (!isRecord(data) || !Array.isArray(data.suggestions)) {
    throw new GeocodePlaceError("Unexpected autocomplete response");
  }

  return data.suggestions.filter(isPlaceSuggestion);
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
