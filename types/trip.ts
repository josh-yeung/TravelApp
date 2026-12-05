import type { ImageSourcePropType } from "react-native";

/**
 * Shared trip types — contract for UI mocks, Edge Function JSON, and (later) Postgres.
 * Used by the UI mocks and by `supabase/functions/generate-trip` (Edge types mirrored without RN).
 */

/** [longitude, latitude] — Mapbox / GeoJSON order. */
export type LngLat = [number, number];

/**
 * Local require() assets or remote URL strings (API-generated trips).
 * expo-image accepts both.
 */
export type TripImageSource = ImageSourcePropType | string;

/** Trip list card + header identity. */
export interface Trip {
  id: string;
  title: string;
  dateRange: string;
  startDate: string;
  endDate: string;
  image: TripImageSource;
  center: LngLat;
}

/** One place on a day timeline / map pin. */
export interface TripSpot {
  id: string;
  name: string;
  category: string;
  image: TripImageSource;
  coordinates: LngLat;
  transitLabel: string;
  /** Street address used for geocoding or shown after verification. */
  address?: string;
  /** Geoapify place id after Brain 2 accepts the stop. */
  geoapifyPlaceId?: string;
  /** Canonical place name from Geoapify when it differs from Gemini’s label. */
  verifiedName?: string;
}

/** Spots + summary for a single calendar day. */
export interface TripDayItinerary {
  date: string;
  distanceLabel: string;
  spotsCount: number;
  spots: TripSpot[];
}

/** Map center + day-keyed itineraries for one trip. */
export interface TripGeo {
  center: LngLat;
  days: Record<string, TripDayItinerary>;
}

// ---------------------------------------------------------------------------
// Plan wizard → generate-trip request (Slice 4: Plan How CTA)
// ---------------------------------------------------------------------------

export interface GenerateTripRequest {
  destinations: string[];
  startDate: string;
  endDate: string;
  /** Vibes / cuisine filters from Plan What (optional). */
  cuisines?: string[];
  diningStyles?: string[];
  /**
   * Per-activity interest 0–3 from Plan What
   * (landmarks / restaurants / nightlife / nature / shopping).
   */
  activityLevels?: Record<string, number>;
  /**
   * Sub-filter labels per activity id (landmarks / nightlife / nature / shopping).
   * Empty or omitted family = any style once interest > 0.
   */
  activityFilters?: Record<string, string[]>;
  mode?: string;
  startingLocation: string;
  transitIds: string[];
  accommodationIds: string[];
  budget: number;
  pacingId: string;
  spotsPerDay: number;
}
// ---------------------------------------------------------------------------
// Brain 1 (Gemini) draft — before Geoapify verification
// ---------------------------------------------------------------------------

export interface GeminiDraftStop {
  name: string;
  /** Prefer a full street address; null → Brain 2 falls back to name + city. */
  address: string | null;
  category: string;
  /** 1-based day index within the trip. */
  day: number;
  approxTime?: string;
}

export interface GeminiDraftItinerary {
  title: string;
  destinationLabel: string;
  startDate: string;
  endDate: string;
  stops: GeminiDraftStop[];
}

// ---------------------------------------------------------------------------
// generate-trip success payload (Slice 3+)
// ---------------------------------------------------------------------------

export interface GenerateTripResponse {
  trip: Trip;
  geo: TripGeo;
}
