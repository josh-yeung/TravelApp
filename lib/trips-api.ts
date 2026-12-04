import { removeGeneratedTrip, saveGeneratedTrip } from "@/lib/generated-trips";
import { supabase } from "@/lib/supabase";
import type { GenerateTripResponse, Trip, TripGeo } from "@/types/trip";

interface TripRow {
  id: string;
  title: string;
  date_range: string;
  start_date: string;
  end_date: string;
  image_url: string | null;
  center_lng: number;
  center_lat: number;
  geo: TripGeo;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isTripGeo(value: unknown): value is TripGeo {
  if (!isRecord(value) || !Array.isArray(value.center) || !isRecord(value.days)) {
    return false;
  }
  return (
    value.center.length === 2 &&
    typeof value.center[0] === "number" &&
    typeof value.center[1] === "number"
  );
}

function rowToTrip(row: TripRow): Trip {
  return {
    id: row.id,
    title: row.title,
    dateRange: row.date_range,
    startDate: row.start_date,
    endDate: row.end_date,
    image: row.image_url ?? "",
    center: [row.center_lng, row.center_lat],
  };
}

function parseRow(value: unknown): TripRow | null {
  if (!isRecord(value)) {
    return null;
  }
  if (
    typeof value.id !== "string" ||
    typeof value.title !== "string" ||
    typeof value.date_range !== "string" ||
    typeof value.start_date !== "string" ||
    typeof value.end_date !== "string" ||
    typeof value.center_lng !== "number" ||
    typeof value.center_lat !== "number" ||
    !isTripGeo(value.geo)
  ) {
    return null;
  }

  return {
    id: value.id,
    title: value.title,
    date_range: value.date_range,
    start_date: value.start_date,
    end_date: value.end_date,
    image_url: typeof value.image_url === "string" ? value.image_url : null,
    center_lng: value.center_lng,
    center_lat: value.center_lat,
    geo: value.geo,
  };
}

export async function listMyTrips(): Promise<Trip[]> {
  const { data, error } = await supabase
    .from("trips")
    .select(
      "id, title, date_range, start_date, end_date, image_url, center_lng, center_lat, geo"
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const trips: Trip[] = [];
  for (const item of data ?? []) {
    const row = parseRow(item);
    if (row) {
      trips.push(rowToTrip(row));
    }
  }
  return trips;
}

export async function deleteTrip(id: string): Promise<void> {
  const { error } = await supabase.from("trips").delete().eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  removeGeneratedTrip(id);
}

export async function getTripWithGeo(
  id: string
): Promise<GenerateTripResponse | null> {
  const { data, error } = await supabase
    .from("trips")
    .select(
      "id, title, date_range, start_date, end_date, image_url, center_lng, center_lat, geo"
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  const row = parseRow(data);
  if (!row) {
    return null;
  }

  const payload: GenerateTripResponse = {
    trip: rowToTrip(row),
    geo: row.geo,
  };

  // Warm in-memory cache for day itinerary lookups this session.
  saveGeneratedTrip(payload);
  return payload;
}
