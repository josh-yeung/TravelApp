/** MVP caps so the Edge Function stays under Supabase idle/memory limits. */

export const MAX_TRIP_DAYS = 6;
export const MAX_SPOTS_PER_DAY = 2;
export const MAX_TOTAL_STOPS = MAX_TRIP_DAYS * MAX_SPOTS_PER_DAY; // 12
/** Hard cap on cities planned from one region expansion. */
export const MAX_REGION_CITIES = 4;
export const GEOCODE_CONCURRENCY = 3;

export function countInclusiveDays(startDate: string, endDate: string): number {
  const start = Date.parse(`${startDate}T12:00:00Z`);
  const end = Date.parse(`${endDate}T12:00:00Z`);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) {
    return 1;
  }
  return Math.floor((end - start) / 86_400_000) + 1;
}

/** Clamp request so Gemini + Geoapify work stays small. */
export function clampTripWindow(
  startDate: string,
  endDate: string,
  spotsPerDay: number
): { endDate: string; spotsPerDay: number; dayCount: number } {
  const rawDays = countInclusiveDays(startDate, endDate);
  const dayCount = Math.min(Math.max(rawDays, 1), MAX_TRIP_DAYS);
  const cappedSpots = Math.min(
    Math.max(Math.floor(spotsPerDay), 1),
    MAX_SPOTS_PER_DAY
  );

  const startMs = Date.parse(`${startDate}T12:00:00Z`);
  const cappedEnd = new Date(startMs + (dayCount - 1) * 86_400_000)
    .toISOString()
    .slice(0, 10);

  return {
    endDate: cappedEnd,
    spotsPerDay: cappedSpots,
    dayCount,
  };
}

/** Run async work with a fixed concurrency limit. */
export async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;

  async function runWorker(): Promise<void> {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await worker(items[index], index);
    }
  }

  const poolSize = Math.min(concurrency, Math.max(items.length, 1));
  await Promise.all(Array.from({ length: poolSize }, () => runWorker()));
  return results;
}
