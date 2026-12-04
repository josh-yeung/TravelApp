import {
  categoryFallbackImage,
  PLACEHOLDER_IMAGE,
} from "./unsplash.ts";
import type {
  GeminiDraftItinerary,
  GeminiDraftStop,
  GenerateTripResponse,
  GeoapifyHit,
  LngLat,
  TripDayItinerary,
  TripSpot,
} from "./types.ts";

export { PLACEHOLDER_IMAGE };

function addDaysIso(startDate: string, dayOffset: number): string {
  const ms = Date.parse(`${startDate}T12:00:00Z`) + dayOffset * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

function formatDateRange(startDate: string, endDate: string): string {
  const start = new Date(`${startDate}T12:00:00Z`);
  const end = new Date(`${endDate}T12:00:00Z`);
  const opts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  };
  const a = start.toLocaleDateString("en-US", opts);
  const b = end.toLocaleDateString("en-US", opts);
  if (start.getUTCMonth() === end.getUTCMonth()) {
    return `${a} - ${end.getUTCDate()}`;
  }
  return `${a} - ${b}`;
}

function slugId(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
}

function transitLabelForIndex(
  index: number,
  transitIds: string[]
): string {
  if (transitIds.length === 0) {
    return index === 0 ? "Start" : "Walk 10 min";
  }
  const id = transitIds[index % transitIds.length] ?? "walk";
  const labels: Record<string, string> = {
    walk: "Walk 10 min",
    metro: "Metro 15 min",
    bus: "Bus 20 min",
    taxi: "Taxi 10 min",
    bike: "Bike 15 min",
    train: "Train 25 min",
  };
  return index === 0 ? "Start" : labels[id] ?? "Walk 10 min";
}

/** Stable key to look up a verified stop's Unsplash URL. */
export function stopImageKey(stop: GeminiDraftStop, index: number): string {
  return `${stop.day}:${index}:${stop.name.trim().toLowerCase()}`;
}

export function assembleResponse(args: {
  draft: GeminiDraftItinerary;
  verified: Array<{ stop: GeminiDraftStop; hit: GeoapifyHit }>;
  center: LngLat;
  transitIds: string[];
  /** Destination-based display title (not Gemini tagline). */
  title: string;
  coverImage: string | null;
  /** Map of stopImageKey → Unsplash URL */
  spotImages: Record<string, string>;
}): GenerateTripResponse {
  const {
    draft,
    verified,
    center,
    transitIds,
    title,
    coverImage,
    spotImages,
  } = args;
  const tripId = crypto.randomUUID();

  const byDay = new Map<
    number,
    Array<{ stop: GeminiDraftStop; hit: GeoapifyHit; verifiedIndex: number }>
  >();
  verified.forEach((item, verifiedIndex) => {
    const day = Math.max(1, Math.floor(item.stop.day));
    const list = byDay.get(day) ?? [];
    list.push({ ...item, verifiedIndex });
    byDay.set(day, list);
  });

  const days: Record<string, TripDayItinerary> = {};
  const sortedDays = [...byDay.keys()].sort((a, b) => a - b);

  for (const dayNum of sortedDays) {
    const items = byDay.get(dayNum) ?? [];
    const date = addDaysIso(draft.startDate, dayNum - 1);
    const spots: TripSpot[] = items.map((item, index) => {
      const key = stopImageKey(item.stop, item.verifiedIndex);
      const image =
        spotImages[key] || categoryFallbackImage(item.stop.category);
      return {
        id: `${slugId(item.stop.name) || "spot"}-${dayNum}-${index}`,
        name: item.stop.name,
        category: item.stop.category || "Attraction",
        image,
        coordinates: item.hit.coordinates,
        transitLabel: transitLabelForIndex(index, transitIds),
        address: item.hit.formatted,
        geoapifyPlaceId: item.hit.placeId || undefined,
        verifiedName: item.hit.name || undefined,
      };
    });

    days[date] = {
      date,
      distanceLabel: spots.length > 1 ? "~local" : "0km",
      spotsCount: spots.length,
      spots,
    };
  }

  const displayTitle =
    title.trim() || draft.destinationLabel.trim() || "Trip";

  return {
    trip: {
      id: tripId,
      title: displayTitle,
      dateRange: formatDateRange(draft.startDate, draft.endDate),
      startDate: draft.startDate,
      endDate: draft.endDate,
      image: coverImage || PLACEHOLDER_IMAGE,
      center,
    },
    geo: {
      center,
      days,
    },
  };
}
