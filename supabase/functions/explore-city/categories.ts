/** Explore chip ids → Geoapify Places category filters + popularity scoring. */

export type ExploreCategoryId =
  | "popular"
  | "restaurants"
  | "landmarks"
  | "photo-spots";

/**
 * Prefer landmark-grade OSM categories. Avoid broad `tourism.attraction`
 * (fountains, clocks, minor artwork) which floods results with obscure POIs.
 */
const CATEGORY_TO_PLACES: Record<ExploreCategoryId, string> = {
  popular:
    "heritage.unesco,entertainment.museum,tourism.sights.castle,tourism.sights.tower,tourism.sights.place_of_worship.cathedral,tourism.sights.place_of_worship.temple,tourism.sights.place_of_worship.mosque,tourism.sights.memorial.monument,tourism.sights.monastery,tourism.sights.archaeological_site,tourism.sights.ruines,tourism.sights.fort,tourism.sights.city_gate,tourism.attraction.viewpoint",
  landmarks:
    "heritage.unesco,entertainment.museum,tourism.sights.castle,tourism.sights.tower,tourism.sights.place_of_worship.cathedral,tourism.sights.place_of_worship.temple,tourism.sights.place_of_worship.mosque,tourism.sights.memorial.monument,tourism.sights.monastery,tourism.sights.archaeological_site,tourism.sights.ruines,tourism.sights.fort,tourism.sights.city_gate,tourism.sights.manor",
  restaurants: "catering.restaurant",
  "photo-spots":
    "tourism.attraction.viewpoint,heritage.unesco,tourism.sights.tower,tourism.sights.castle,tourism.sights.bridge,tourism.sights.memorial.monument",
};

/** Categories that are usually not “must-see” travel spots. */
const LOW_VALUE_CATEGORY_PATTERN =
  /\b(clock|fountain|artwork|mural|wayside_cross|milestone|boundary_stone|pillory|conference_centre|information|ranger_station|memorial\.(aircraft|locomotive|railway_car|tank|ship))\b/i;

/**
 * Higher = more likely a famous / tourist-facing place.
 * Longest / most specific keys should win when scoring a hit.
 */
const CATEGORY_WEIGHTS: Array<{ pattern: RegExp; weight: number }> = [
  { pattern: /^heritage\.unesco$/, weight: 120 },
  { pattern: /^entertainment\.museum$/, weight: 95 },
  { pattern: /^tourism\.sights\.castle$/, weight: 90 },
  { pattern: /^tourism\.sights\.tower$/, weight: 88 },
  { pattern: /^tourism\.sights\.place_of_worship\.cathedral$/, weight: 88 },
  { pattern: /^tourism\.sights\.place_of_worship\.temple$/, weight: 85 },
  { pattern: /^tourism\.sights\.place_of_worship\.mosque$/, weight: 85 },
  { pattern: /^tourism\.sights\.memorial\.monument$/, weight: 82 },
  { pattern: /^tourism\.sights\.monastery$/, weight: 78 },
  { pattern: /^tourism\.sights\.archaeological_site$/, weight: 78 },
  { pattern: /^tourism\.sights\.fort$/, weight: 76 },
  { pattern: /^tourism\.sights\.city_gate$/, weight: 74 },
  { pattern: /^tourism\.sights\.ruines$/, weight: 72 },
  { pattern: /^tourism\.sights\.bridge$/, weight: 70 },
  { pattern: /^tourism\.attraction\.viewpoint$/, weight: 68 },
  { pattern: /^tourism\.sights\.place_of_worship/, weight: 60 },
  { pattern: /^tourism\.sights/, weight: 45 },
  { pattern: /^catering\.restaurant$/, weight: 50 },
  { pattern: /^catering\.cafe$/, weight: 35 },
];

export const EXPLORE_CATEGORY_IDS: ExploreCategoryId[] = [
  "popular",
  "restaurants",
  "landmarks",
  "photo-spots",
];

export function parseExploreCategoryId(value: unknown): ExploreCategoryId {
  if (typeof value === "string") {
    const trimmed = value.trim().toLowerCase();
    if (
      trimmed === "popular" ||
      trimmed === "restaurants" ||
      trimmed === "landmarks" ||
      trimmed === "photo-spots"
    ) {
      return trimmed;
    }
  }
  return "popular";
}

export function placesCategoriesForChip(chip: ExploreCategoryId): string {
  return CATEGORY_TO_PLACES[chip];
}

export function isLowValuePlace(categoryKeys: string[]): boolean {
  if (categoryKeys.length === 0) {
    return false;
  }
  const hasHighSignal = categoryKeys.some((key) =>
    CATEGORY_WEIGHTS.some(
      (entry) => entry.weight >= 68 && entry.pattern.test(key)
    )
  );
  if (hasHighSignal) {
    return false;
  }
  return categoryKeys.some((key) => LOW_VALUE_CATEGORY_PATTERN.test(key));
}

/** Best matching category weight for a Places hit (0 if unknown). */
export function categoryPopularityScore(categoryKeys: string[]): number {
  let best = 0;
  for (const key of categoryKeys) {
    for (const entry of CATEGORY_WEIGHTS) {
      if (entry.pattern.test(key) && entry.weight > best) {
        best = entry.weight;
      }
    }
  }
  return best;
}

/**
 * Rank tourist-facing places above “nearest random OSM node”.
 * Distance is a tie-breaker, not the main signal.
 */
export function rankPlaceScore(
  categoryKeys: string[],
  distanceMeters: number | null
): number {
  const categoryScore = categoryPopularityScore(categoryKeys);
  const distance = distanceMeters ?? 5000;
  const distancePenalty = Math.min(distance, 12000) / 120; // 0–100
  return categoryScore * 10 - distancePenalty;
}

/** Map Geoapify category keys → short UI labels on experience cards. */
export function displayCategoryFromKeys(keys: string[]): string {
  const joined = keys.join(" ").toLowerCase();
  if (/\b(restaurant|cafe|catering)\b/.test(joined)) {
    if (/\bcafe\b/.test(joined)) {
      return "Cafe";
    }
    return "Restaurant";
  }
  if (/\b(museum|gallery)\b/.test(joined)) {
    return "Culture";
  }
  if (/\bunesco\b/.test(joined)) {
    return "Heritage";
  }
  if (/\b(viewpoint|photo)\b/.test(joined)) {
    return "Photo spot";
  }
  if (/\b(park|garden)\b/.test(joined)) {
    return "Park";
  }
  if (/\b(attraction|sights|tourism|monument|castle|palace|heritage)\b/.test(joined)) {
    return "Attraction";
  }
  return "Place";
}
