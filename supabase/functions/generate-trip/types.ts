/** Edge-side trip contracts (mirrors app `types/trip.ts`, without React Native types). */

export type LngLat = [number, number];

export interface Trip {
  id: string;
  title: string;
  dateRange: string;
  startDate: string;
  endDate: string;
  image: string;
  center: LngLat;
}

export interface TripSpot {
  id: string;
  name: string;
  category: string;
  image: string;
  coordinates: LngLat;
  transitLabel: string;
  address?: string;
  geoapifyPlaceId?: string;
  verifiedName?: string;
}

export interface TripDayItinerary {
  date: string;
  distanceLabel: string;
  spotsCount: number;
  spots: TripSpot[];
}

export interface TripGeo {
  center: LngLat;
  days: Record<string, TripDayItinerary>;
}

export interface GenerateTripRequest {
  destinations: string[];
  startDate: string;
  endDate: string;
  cuisines?: string[];
  diningStyles?: string[];
  /** Per-activity interest 0–3 from Plan What (wired into Gemini mix prompts). */
  activityLevels?: Record<string, number>;
  /** Sub-filter labels per activity (landmarks / nightlife / nature / shopping). */
  activityFilters?: Record<string, string[]>;
  mode?: string;
  startingLocation: string;
  transitIds: string[];
  accommodationIds: string[];
  budget: number;
  pacingId: string;
  spotsPerDay: number;
}
export interface GeminiDraftStop {
  name: string;
  address: string | null;
  category: string;
  day: number;
  approxTime?: string;
  /** City this stop belongs to (set during multi-city assembly). */
  city?: string;
}

export interface GeminiDraftItinerary {
  title: string;
  destinationLabel: string;
  startDate: string;
  endDate: string;
  stops: GeminiDraftStop[];
}

export interface GenerateTripResponse {
  trip: Trip;
  geo: TripGeo;
}

export interface GeoapifyHit {
  placeId: string;
  name: string;
  formatted: string;
  coordinates: LngLat;
  confidence: number;
  resultType: string;
}
