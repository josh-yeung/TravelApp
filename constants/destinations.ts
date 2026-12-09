import type { Destination } from "@/types/destination";

/**
 * Canonical destination registry.
 * Explore carousels and Plan lists may use different images, but they must
 * share these ids so city → Plan handoff resolves the same place.
 */
export const DESTINATIONS = {
  tokyo: {
    id: "tokyo",
    name: "Tokyo",
    region: "Japan",
    kind: "city",
  },
  nyc: {
    id: "nyc",
    name: "NYC",
    region: "USA",
    kind: "city",
  },
  paris: {
    id: "paris",
    name: "Paris",
    region: "France",
    kind: "city",
  },
  london: {
    id: "london",
    name: "London",
    region: "UK",
    kind: "city",
  },
  rome: {
    id: "rome",
    name: "Rome",
    region: "Italy",
    kind: "city",
  },
  barcelona: {
    id: "barcelona",
    name: "Barcelona",
    region: "Spain",
    kind: "city",
  },
  beijing: {
    id: "beijing",
    name: "Beijing",
    region: "China",
    kind: "city",
  },
  balkans: {
    id: "balkans",
    name: "Balkans",
    region: "Europe",
    kind: "region",
  },
  caribbean: {
    id: "caribbean",
    name: "Caribbean",
    region: "Americas",
    kind: "region",
  },
  "middle-east": {
    id: "middle-east",
    name: "Middle East",
    region: "Asia",
    kind: "region",
  },
  istanbul: {
    id: "istanbul",
    name: "Istanbul",
    region: "Turkey",
    kind: "city",
  },
  "east-asia": {
    id: "east-asia",
    name: "East Asia",
    region: "Asia",
    kind: "region",
  },
} as const satisfies Record<string, Destination>;

export type DestinationId = keyof typeof DESTINATIONS;

export function getDestinationById(id: string): Destination | undefined {
  if (Object.prototype.hasOwnProperty.call(DESTINATIONS, id)) {
    return DESTINATIONS[id as DestinationId];
  }
  return undefined;
}

/** Resolves a display name; falls back to the raw id for free-text / Geoapify places. */
export function destinationNameFromId(id: string): string {
  return getDestinationById(id)?.name ?? id;
}

export function destinationNamesFromIds(ids: string[]): string[] {
  return ids.map(destinationNameFromId);
}

/** Stable route id from a Geoapify city name (e.g. "New York" → "new-york"). */
export function slugifyDestinationName(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug.length > 0 ? slug : "place";
}
