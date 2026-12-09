/**
 * Slim Unsplash cascade for Explore POI cards (same secret as generate-trip).
 * Place Details image is preferred in index.ts before calling this.
 */

interface UnsplashUrls {
  raw?: string;
  full?: string;
  regular?: string;
  small?: string;
  thumb?: string;
}

interface UnsplashPhoto {
  urls?: UnsplashUrls;
  links?: { download_location?: string };
  description?: string | null;
  alt_description?: string | null;
}

interface UnsplashSearchResponse {
  results?: UnsplashPhoto[];
}

export const PLACEHOLDER_IMAGE =
  "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&h=600&fit=crop";

const CATEGORY_FALLBACKS: Record<string, string> = {
  attraction:
    "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&h=600&fit=crop",
  museum:
    "https://images.unsplash.com/photo-1554907984-15263bfd63bd?w=800&h=600&fit=crop",
  park:
    "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&h=600&fit=crop",
  restaurant:
    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&h=600&fit=crop",
  cafe:
    "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&h=600&fit=crop",
  default: PLACEHOLDER_IMAGE,
};

const CATEGORY_SEARCH_BOOST: Record<string, string> = {
  attraction: "landmark travel",
  museum: "museum architecture",
  park: "park nature",
  restaurant: "restaurant dining",
  cafe: "cafe coffee",
  default: "travel landmark",
};

function normalizeBucket(category: string): string {
  const s = category.toLowerCase();
  if (/\b(cafe|café|coffee)\b/.test(s)) return "cafe";
  if (/\b(restaurant|dining|food)\b/.test(s)) return "restaurant";
  if (/\b(museum|culture|gallery)\b/.test(s)) return "museum";
  if (/\b(park|garden)\b/.test(s)) return "park";
  if (/\b(attraction|landmark|photo|viewpoint|place)\b/.test(s)) {
    return "attraction";
  }
  return "default";
}

function pickUrl(photo: UnsplashPhoto): string | null {
  const urls = photo.urls;
  if (!urls) return null;
  return urls.regular ?? urls.small ?? urls.thumb ?? null;
}

async function trackDownload(
  accessKey: string,
  downloadLocation: string | undefined
): Promise<void> {
  if (!downloadLocation) return;
  try {
    await fetch(downloadLocation, {
      headers: { Authorization: `Client-ID ${accessKey}` },
    });
  } catch {
    // best-effort
  }
}

async function searchPhoto(
  accessKey: string,
  query: string
): Promise<string | null> {
  const trimmed = query.trim();
  if (!trimmed) return null;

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
  } catch {
    return null;
  }

  if (!response.ok) return null;

  const data = (await response.json()) as UnsplashSearchResponse;
  const photo = (data.results ?? []).find((p) => pickUrl(p) !== null);
  if (!photo) return null;

  const imageUrl = pickUrl(photo);
  if (!imageUrl) return null;

  void trackDownload(accessKey, photo.links?.download_location);
  return imageUrl;
}

export function categoryFallbackImage(category: string): string {
  return CATEGORY_FALLBACKS[normalizeBucket(category)] ?? PLACEHOLDER_IMAGE;
}

/** Exact place → city+category → curated static URL. Max 2 Unsplash calls. */
export async function searchPhotoCascade(
  accessKey: string,
  args: { name: string; city: string; category: string }
): Promise<string> {
  const place = args.name.trim();
  const city = args.city.trim();
  const bucket = normalizeBucket(args.category);
  const boost = CATEGORY_SEARCH_BOOST[bucket] ?? CATEGORY_SEARCH_BOOST.default;

  if (place && city) {
    const exact = await searchPhoto(accessKey, `${place} ${city}`);
    if (exact) return exact;
  } else if (place) {
    const exact = await searchPhoto(accessKey, place);
    if (exact) return exact;
  }

  const cityCategory = await searchPhoto(
    accessKey,
    city ? `${city} ${boost}` : boost
  );
  if (cityCategory) return cityCategory;

  return categoryFallbackImage(args.category);
}
