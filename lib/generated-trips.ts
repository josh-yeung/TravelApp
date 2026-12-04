import type {
  GenerateTripResponse,
  Trip,
  TripDayItinerary,
  TripGeo,
} from "@/types/trip";

/**
 * In-memory warm cache for generated/DB-loaded trips (session only).
 * Postgres is the source of truth after Slice 5.
 */

const store = new Map<string, GenerateTripResponse>();

export function saveGeneratedTrip(payload: GenerateTripResponse): void {
  store.set(payload.trip.id, payload);
}

export function removeGeneratedTrip(id: string): void {
  store.delete(id);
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
