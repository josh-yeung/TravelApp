import { clampTripWindow } from "./limits.ts";
import type { GenerateTripRequest } from "./types.ts";

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isIsoDate(value: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(`${value}T12:00:00Z`))
  );
}

export function parseGenerateTripRequest(body: unknown): GenerateTripRequest {
  if (!body || typeof body !== "object") {
    throw new Error("Request body must be a JSON object");
  }
  const raw = body as Record<string, unknown>;

  if (!isStringArray(raw.destinations) || raw.destinations.length === 0) {
    throw new Error("destinations must be a non-empty string array");
  }
  if (!isNonEmptyString(raw.startDate) || !isIsoDate(raw.startDate)) {
    throw new Error("startDate must be YYYY-MM-DD");
  }
  if (!isNonEmptyString(raw.endDate) || !isIsoDate(raw.endDate)) {
    throw new Error("endDate must be YYYY-MM-DD");
  }
  if (raw.endDate < raw.startDate) {
    throw new Error("endDate must be on or after startDate");
  }
  if (!isNonEmptyString(raw.startingLocation)) {
    throw new Error("startingLocation is required");
  }
  if (!isStringArray(raw.transitIds)) {
    throw new Error("transitIds must be a string array");
  }
  if (!isStringArray(raw.accommodationIds)) {
    throw new Error("accommodationIds must be a string array");
  }
  if (typeof raw.budget !== "number" || !Number.isFinite(raw.budget)) {
    throw new Error("budget must be a number");
  }
  if (!isNonEmptyString(raw.pacingId)) {
    throw new Error("pacingId is required");
  }
  if (
    typeof raw.spotsPerDay !== "number" ||
    !Number.isFinite(raw.spotsPerDay) ||
    raw.spotsPerDay < 1
  ) {
    throw new Error("spotsPerDay must be a number >= 1");
  }

  const clamped = clampTripWindow(
    raw.startDate,
    raw.endDate,
    Math.floor(raw.spotsPerDay)
  );

  return {
    destinations: raw.destinations.map((d) => d.trim()).filter(Boolean),
    startDate: raw.startDate,
    endDate: clamped.endDate,
    cuisines: isStringArray(raw.cuisines) ? raw.cuisines.slice(0, 8) : undefined,
    diningStyles: isStringArray(raw.diningStyles)
      ? raw.diningStyles.slice(0, 5)
      : undefined,
    activityLevels: parseActivityLevels(raw.activityLevels),
    activityFilters: parseActivityFilters(raw.activityFilters),
    mode: typeof raw.mode === "string" ? raw.mode : undefined,
    startingLocation: raw.startingLocation.trim(),
    transitIds: raw.transitIds.slice(0, 4),
    accommodationIds: raw.accommodationIds.slice(0, 4),
    budget: raw.budget,
    pacingId: raw.pacingId.trim(),
    spotsPerDay: clamped.spotsPerDay,
  };
}

/** Clamp 0–3 per known activity key; ignore junk / oversized maps. */
function parseActivityLevels(
  value: unknown
): Record<string, number> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  const allowed = new Set([
    "landmarks",
    "restaurants",
    "nightlife",
    "nature",
    "shopping",
  ]);
  const result: Record<string, number> = {};
  for (const [key, rawLevel] of Object.entries(
    value as Record<string, unknown>
  )) {
    if (!allowed.has(key) || typeof rawLevel !== "number" || !Number.isFinite(rawLevel)) {
      continue;
    }
    result[key] = Math.min(3, Math.max(0, Math.floor(rawLevel)));
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

/** Allow-listed activity keys; labels capped per family. */
function parseActivityFilters(
  value: unknown
): Record<string, string[]> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  const allowed = new Set([
    "landmarks",
    "nightlife",
    "nature",
    "shopping",
  ]);
  const result: Record<string, string[]> = {};
  for (const [key, rawList] of Object.entries(
    value as Record<string, unknown>
  )) {
    if (!allowed.has(key) || !isStringArray(rawList)) {
      continue;
    }
    const cleaned = rawList
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 6);
    if (cleaned.length > 0) {
      result[key] = cleaned;
    }
  }
  return Object.keys(result).length > 0 ? result : undefined;
}