import { ensureAnonSession } from "@/lib/ensure-anon-session";
import { supabase } from "@/lib/supabase";
import type { GenerateTripRequest, GenerateTripResponse, Trip, TripGeo } from "@/types/trip";

/**
 * App → Edge bridge for Slice 4.
 * Keys stay on the server; the client only sends the plan wizard payload
 * and receives UI-shaped `{ trip, geo }`.
 */

export class GenerateTripError extends Error {
  readonly dropped: string[];

  constructor(message: string, dropped: string[] = []) {
    super(message);
    this.name = "GenerateTripError";
    this.dropped = dropped;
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
    typeof value[1] === "number"
  );
}

function isTrip(value: unknown): value is Trip {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.dateRange === "string" &&
    typeof value.startDate === "string" &&
    typeof value.endDate === "string" &&
    isLngLat(value.center)
  );
}

function isTripGeo(value: unknown): value is TripGeo {
  if (!isRecord(value) || !isLngLat(value.center) || !isRecord(value.days)) {
    return false;
  }
  return true;
}

function parseDropped(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === "string");
}

function errorMessageFromBody(data: unknown): string | null {
  if (!isRecord(data) || typeof data.error !== "string") {
    return null;
  }
  return data.error;
}

function assertResponse(data: unknown): GenerateTripResponse {
  if (!isRecord(data)) {
    throw new GenerateTripError("Unexpected generate-trip response");
  }

  const message = errorMessageFromBody(data);
  if (message) {
    throw new GenerateTripError(message, parseDropped(data.dropped));
  }

  if (!isTrip(data.trip) || !isTripGeo(data.geo)) {
    throw new GenerateTripError("generate-trip response missing trip or geo");
  }

  return { trip: data.trip, geo: data.geo };
}

export async function generateTrip(
  request: GenerateTripRequest
): Promise<GenerateTripResponse> {
  await ensureAnonSession();

  const { data, error } = await supabase.functions.invoke<unknown>(
    "generate-trip",
    { body: request }
  );

  if (error) {
    const fromBody = errorMessageFromBody(data);
    throw new GenerateTripError(fromBody ?? error.message);
  }

  return assertResponse(data);
}
