/**
 * Known multi-country / multi-island destinations from the plan wizard.
 * Gemini expands these into concrete cities; fallbacks keep planning alive
 * if the model returns junk.
 */
export const REGION_FALLBACKS: Record<string, string[]> = {
  balkans: ["Belgrade", "Sarajevo", "Dubrovnik"],
  caribbean: ["San Juan", "Bridgetown", "Havana"],
  "middle east": ["Dubai", "Amman", "Cairo"],
  "east asia": ["Tokyo", "Seoul", "Taipei"],
};

export function normalizeDestinationKey(name: string): string {
  return name.trim().toLowerCase();
}

export function isKnownRegion(name: string): boolean {
  return normalizeDestinationKey(name) in REGION_FALLBACKS;
}

export function regionFallbackCities(name: string, count: number): string[] {
  const list = REGION_FALLBACKS[normalizeDestinationKey(name)] ?? [];
  const n = Math.max(1, count);
  return list.slice(0, n);
}
