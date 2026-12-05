/** Slim place payload from the geocode-place Edge Function. */
export interface PlaceSuggestion {
  placeId: string;
  /** Display / startingLocation label. */
  formatted: string;
  name: string;
  /** [lng, lat] — Mapbox / GeoJSON order. */
  coordinates: [number, number];
}
