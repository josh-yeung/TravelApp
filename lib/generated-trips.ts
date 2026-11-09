import type {
  GenerateTripResponse,
  Trip,
  TripDayItinerary,
  TripGeo,
} from "@/types/trip";

/**
 * In-memory cache for Slice 4 — holds generate-trip results until Slice 5
 * persists them to Postgres. Survives navigation within the session only.
 */

const store = new Map<string, GenerateTripResponse>();

export function saveGeneratedTrip(payload: GenerateTripResponse): void {
  store.set(payload.trip.id, payload);
}

export function getGeneratedTrip(id: string): Trip | undefined {
  return store.get(id)?.trip;
}

export function getGeneratedTripGeo(id: string): TripGeo | undefined {
  return store.get(id)?.geo;
}

export function getGeneratedDayItinerary(
  id: string,
  date: string
): TripDayItinerary | undefined {
  return store.get(id)?.geo.days[date];
}
