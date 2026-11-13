/** One city's share of the trip after an even day split. */
export interface CityDaySegment {
  city: string;
  /** Inclusive local length of this segment. */
  dayCount: number;
  /** 1-based day index in the overall trip. */
  globalDayStart: number;
}

/**
 * Split `totalDays` as evenly as possible across cities (in visit order).
 * Extra days go to earlier cities (e.g. 5 days / 2 cities → 3 + 2).
 * Never plans more cities than days.
 */
export function evenSplitCityDays(
  cities: string[],
  totalDays: number
): CityDaySegment[] {
  if (cities.length === 0 || totalDays < 1) {
    return [];
  }

  const used = cities.slice(0, totalDays);
  const n = used.length;
  const base = Math.floor(totalDays / n);
  let remainder = totalDays % n;

  const segments: CityDaySegment[] = [];
  let day = 1;
  for (const city of used) {
    const dayCount = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) {
      remainder -= 1;
    }
    segments.push({ city, dayCount, globalDayStart: day });
    day += dayCount;
  }
  return segments;
}
