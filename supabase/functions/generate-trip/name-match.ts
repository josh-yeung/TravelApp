/** Normalize for fuzzy POI name comparison (Gemini vs Geoapify). */
export function normalizePlaceName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(
      /\b(the|cafe|café|restaurant|museum|hotel|bar|park|garden|gallery)\b/g,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Accept when names clearly refer to the same place.
 * Reject street-only snaps with no overlapping place name.
 */
export function namesMatch(geminiName: string, geoapifyName: string): boolean {
  const a = normalizePlaceName(geminiName);
  const b = normalizePlaceName(geoapifyName);
  if (!a || !b) {
    return false;
  }
  if (a === b) {
    return true;
  }
  if (a.includes(b) || b.includes(a)) {
    return true;
  }

  const aTokens = new Set(a.split(" ").filter((t) => t.length > 2));
  const bTokens = b.split(" ").filter((t) => t.length > 2);
  if (aTokens.size === 0 || bTokens.length === 0) {
    return false;
  }
  const overlap = bTokens.filter((t) => aTokens.has(t)).length;
  const ratio = overlap / Math.max(aTokens.size, bTokens.length);
  return ratio >= 0.5;
}
