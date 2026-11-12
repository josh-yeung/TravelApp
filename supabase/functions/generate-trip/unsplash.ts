/**
 * Unsplash Search — cover + POI photos for generate-trip.
 * Access Key stays in Edge secrets only; hotlink returned urls.*.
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

interface UnsplashPhoto {
  urls?: UnsplashUrls;
  links?: UnsplashLinks;
}

interface UnsplashSearchResponse {
  results?: UnsplashPhoto[];
}

function pickUrl(photo: UnsplashPhoto, size: "small" | "regular"): string | null {
  const urls = photo.urls;
  if (!urls) {
    return null;
  }
  if (size === "regular") {
    return urls.regular ?? urls.small ?? urls.thumb ?? null;
  }
  return urls.small ?? urls.regular ?? urls.thumb ?? null;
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
    // download_location already includes client_id in some responses; always send auth header
    await fetch(url.toString(), {
      headers: { Authorization: `Client-ID ${accessKey}` },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    console.error("Unsplash download track failed:", message);
  }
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
  url.searchParams.set("per_page", "1");
  url.searchParams.set("orientation", "landscape");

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

  const photo = data.results?.[0];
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
