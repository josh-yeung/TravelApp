/**
 * Unsplash Search — cover + POI photos for generate-trip.
 * Access Key stays in Edge secrets only; hotlink returned urls.*.
 *
 * Spot photos use a cascade: exact place → city+category → curated category URL.
 * Max 2 Unsplash searches per stop, then a static fallback (quota + latency safe).
 */

interface UnsplashUrls {
  raw?: string;
  full?: string;
  regular?: string;
  small?: string;
  thumb?: string;
}

interface UnsplashLinks {
  download_location?: string;
}

interface UnsplashTag {
  title?: string;
}

interface UnsplashPhoto {
  urls?: UnsplashUrls;
  links?: UnsplashLinks;
  description?: string | null;
  alt_description?: string | null;
  tags?: UnsplashTag[];
}

interface UnsplashSearchResponse {
  results?: UnsplashPhoto[];
}

/** Normalized buckets used for search boosts + curated fallbacks. */
export type ImageCategory =
  | "attraction"
  | "museum"
  | "park"
  | "restaurant"
  | "cafe"
  | "bar"
  | "mall"
  | "market"
  | "beach"
  | "default";

export type PhotoSearchTier = "exact" | "city_category" | "fallback";

export interface PhotoSearchResult {
  url: string;
  tier: PhotoSearchTier;
}

/** Global travel placeholder when nothing category-specific fits. */
export const PLACEHOLDER_IMAGE =
  "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=400&h=400&fit=crop";

/**
 * Curated hotlinked Unsplash URLs (same pattern as PLACEHOLDER_IMAGE).
 * Used only after live search misses — keeps spot cards on-theme.
 */
const CATEGORY_FALLBACKS: Record<ImageCategory, string> = {
  attraction:
    "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=400&h=400&fit=crop",
  museum:
    "https://images.unsplash.com/photo-1566127444979-b3d2b79171b3?w=400&h=400&fit=crop",
  park:
    "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400&h=400&fit=crop",
  restaurant:
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400&h=400&fit=crop",
  cafe:
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=400&h=400&fit=crop",
  bar:
    "https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=400&h=400&fit=crop",
  mall:
    "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400&h=400&fit=crop",
  market:
    "https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=400&h=400&fit=crop",
  beach:
    "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=400&h=400&fit=crop",
  default: PLACEHOLDER_IMAGE,
};

/** Appended to city when exact place search misses. */
const CATEGORY_SEARCH_BOOST: Record<ImageCategory, string> = {
  attraction: "landmark travel",
  museum: "museum architecture",
  park: "park nature",
  restaurant: "restaurant dining",
  cafe: "cafe coffee",
  bar: "bar nightlife cocktail",
  mall: "shopping mall retail",
  market: "market street food",
  beach: "beach coastline",
  default: "travel landmark",
};

function pickUrl(
  photo: UnsplashPhoto,
  size: "small" | "regular"
): string | null {
  const urls = photo.urls;
  if (!urls) {
    return null;
  }
  if (size === "regular") {
    return urls.regular ?? urls.small ?? urls.thumb ?? null;
  }
  return urls.small ?? urls.regular ?? urls.thumb ?? null;
}

function photoText(photo: UnsplashPhoto): string {
  const tags = (photo.tags ?? [])
    .map((t) => t.title ?? "")
    .filter((t) => t.length > 0)
    .join(" ");
  return [photo.description, photo.alt_description, tags]
    .filter((part): part is string => typeof part === "string" && part.length > 0)
    .join(" ")
    .toLowerCase();
}

/** Prefer a result whose text overlaps query tokens; else first with a URL. */
function pickBestPhoto(
  photos: UnsplashPhoto[],
  query: string,
  size: "small" | "regular"
): UnsplashPhoto | null {
  if (photos.length === 0) {
    return null;
  }

  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length > 2);

  let best: UnsplashPhoto | null = null;
  let bestScore = -1;

  for (const photo of photos) {
    if (!pickUrl(photo, size)) {
      continue;
    }
    const text = photoText(photo);
    let score = 0;
    for (const token of tokens) {
      if (text.includes(token)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = photo;
    }
  }

  return best ?? photos.find((p) => pickUrl(p, size) !== null) ?? null;
}

/** Guideline: ping download_location when an image is used (fire-and-forget). */
async function trackDownload(
  accessKey: string,
  downloadLocation: string | undefined
): Promise<void> {
  if (!downloadLocation) {
    return;
  }
  try {
    const url = new URL(downloadLocation);
    await fetch(url.toString(), {
      headers: { Authorization: `Client-ID ${accessKey}` },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    console.error("Unsplash download track failed:", message);
  }
}

/**
 * Map free-text Gemini / UI categories onto the extended fallback set.
 * Loose matching so "National Park", "Nightclub", "Shopping Center" still resolve.
 */
export function normalizeImageCategory(
  raw: string | undefined | null
): ImageCategory {
  const s = (raw ?? "").toLowerCase().trim();
  if (!s) {
    return "default";
  }

  if (
    /\b(beach|coast|seaside|waterfront|harbor|harbour|ocean|lake shore)\b/.test(
      s
    )
  ) {
    return "beach";
  }
  if (/\b(market|bazaar|souk|farmers?\s*market)\b/.test(s)) {
    return "market";
  }
  if (
    /\b(mall|shopping|boutique|department\s*store|retail|outlet)\b/.test(s)
  ) {
    return "mall";
  }
  if (
    /\b(bar|pub|nightlife|nightclub|cocktail|wine\s*bar|brewery|speakeasy)\b/.test(
      s
    )
  ) {
    return "bar";
  }
  if (/\b(cafe|café|coffee|bakery|tea\s*house)\b/.test(s)) {
    return "cafe";
  }
  if (
    /\b(restaurant|dining|bistro|eatery|steakhouse|trattoria|brasserie)\b/.test(
      s
    )
  ) {
    return "restaurant";
  }
  if (/\b(museum|gallery|exhibit|exhibition)\b/.test(s)) {
    return "museum";
  }
  if (
    /\b(park|garden|botanic|botanical|nature\s*reserve|national\s*park|green\s*space)\b/.test(
      s
    )
  ) {
    return "park";
  }
  if (
    /\b(attraction|landmark|monument|tower|castle|temple|cathedral|palace|viewpoint|plaza|square)\b/.test(
      s
    )
  ) {
    return "attraction";
  }

  return "default";
}

export function categoryFallbackImage(
  category: string | undefined | null
): string {
  return CATEGORY_FALLBACKS[normalizeImageCategory(category)];
}

/** Light cleanup so Unsplash search is less noisy. */
export function normalizePlaceName(name: string): string {
  return name
    .replace(/["'`]/g, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/\s*[-–—]\s*.+$/u, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Search Unsplash; returns a hotlinkable image URL or null on miss/error.
 * @param size `regular` for trip cover, `small` for spot cards
 */
export async function searchPhoto(
  accessKey: string,
  query: string,
  size: "small" | "regular" = "small"
): Promise<string | null> {
  const trimmed = query.trim();
  if (!trimmed) {
    return null;
  }

  const url = new URL("https://api.unsplash.com/search/photos");
  url.searchParams.set("query", trimmed);
  url.searchParams.set("per_page", "5");
  url.searchParams.set("orientation", "landscape");
  url.searchParams.set("content_filter", "high");

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      headers: {
        Authorization: `Client-ID ${accessKey}`,
        "Accept-Version": "v1",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    console.error(`Unsplash search failed for "${trimmed}":`, message);
    return null;
  }

  if (!response.ok) {
    const body = await response.text();
    console.error(
      `Unsplash search HTTP ${response.status} for "${trimmed}":`,
      body
    );
    return null;
  }

  let data: UnsplashSearchResponse;
  try {
    data = (await response.json()) as UnsplashSearchResponse;
  } catch {
    console.error(`Unsplash search JSON parse failed for "${trimmed}"`);
    return null;
  }

  const photo = pickBestPhoto(data.results ?? [], trimmed, size);
  if (!photo) {
    return null;
  }

  const imageUrl = pickUrl(photo, size);
  if (!imageUrl) {
    return null;
  }

  // Do not await — keep Edge latency low; tracking is best-effort.
  void trackDownload(accessKey, photo.links?.download_location);

  return imageUrl;
}

/**
 * POI photo waterfall: exact place → city + category boost → curated fallback.
 * At most 2 Unsplash API calls per stop.
 */
export async function searchPhotoCascade(
  accessKey: string,
  args: {
    name: string;
    city: string;
    category: string;
    size?: "small" | "regular";
  }
): Promise<PhotoSearchResult> {
  const size = args.size ?? "small";
  const place = normalizePlaceName(args.name);
  const city = args.city.trim();
  const bucket = normalizeImageCategory(args.category);
  const boost = CATEGORY_SEARCH_BOOST[bucket];

  if (place && city) {
    const exact = await searchPhoto(accessKey, `${place} ${city}`, size);
    if (exact) {
      return { url: exact, tier: "exact" };
    }
  } else if (place) {
    const exact = await searchPhoto(accessKey, place, size);
    if (exact) {
      return { url: exact, tier: "exact" };
    }
  }

  const cityCategoryQuery = city ? `${city} ${boost}` : boost;
  const cityCategory = await searchPhoto(accessKey, cityCategoryQuery, size);
  if (cityCategory) {
    return { url: cityCategory, tier: "city_category" };
  }

  return {
    url: categoryFallbackImage(args.category),
    tier: "fallback",
  };
}

export function destinationTitle(destinations: string[]): string {
  return destinations
    .map((d) => d.trim())
    .filter((d) => d.length > 0)
    .join(" & ");
}

export function coverSearchQuery(destinations: string[]): string {
  const label = destinations
    .map((d) => d.trim())
    .filter((d) => d.length > 0)
    .join(" ");
  return label ? `${label} travel landmark` : "travel landmark";
}
