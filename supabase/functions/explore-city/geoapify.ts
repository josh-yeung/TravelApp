/**
 * Geoapify helpers for Explore city browse:
 * geocode city center → Places nearby → optional Place Details image.
 */

export type LngLat = [number, number];

export interface CityCenter {
  name: string;
  formatted: string;
  coordinates: LngLat;
  placeId: string;
}

export interface PlaceHit {
  placeId: string;
  name: string;
  categoryKeys: string[];
  neighborhood: string;
  coordinates: LngLat;
  distanceMeters: number | null;
}

interface GeocodeResult {
  place_id?: string;
  name?: string;
  formatted?: string;
  city?: string;
  lat?: number;
  lon?: number;
  result_type?: string;
}

interface GeocodeResponse {
  results?: GeocodeResult[];
}

interface PlacesFeatureProperties {
  place_id?: string;
  name?: string;
  datasource?: { raw?: { name?: string } };
  categories?: string[];
  suburb?: string;
  district?: string;
  neighbourhood?: string;
  neighborhood?: string;
  city?: string;
  formatted?: string;
  address_line2?: string;
  lat?: number;
  lon?: number;
  distance?: number;
}

interface PlacesResponse {
  features?: Array<{
    properties?: PlacesFeatureProperties;
    geometry?: { coordinates?: number[] };
  }>;
}

interface PlaceDetailsProperties {
  wiki_and_media?: {
    image?: string;
  };
}

interface PlaceDetailsResponse {
  features?: Array<{
    properties?: PlaceDetailsProperties;
  }>;
}

function isFiniteCoord(lat: number, lon: number): boolean {
  return Number.isFinite(lat) && Number.isFinite(lon);
}

/** Forward geocode a city name to a center point. */
export async function geocodeCityCenter(
  apiKey: string,
  cityName: string
): Promise<CityCenter | null> {
  const query = cityName.trim();
  if (!query) {
    return null;
  }

  const url = new URL("https://api.geoapify.com/v1/geocode/search");
  url.searchParams.set("text", query);
  url.searchParams.set("type", "city");
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");
  url.searchParams.set("apiKey", apiKey);

  const response = await fetch(url.toString());
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Geoapify geocode failed (${response.status}): ${body}`);
  }

  const data = (await response.json()) as GeocodeResponse;
  const first = data.results?.[0];
  if (
    !first ||
    typeof first.lat !== "number" ||
    typeof first.lon !== "number" ||
    !isFiniteCoord(first.lat, first.lon)
  ) {
    return null;
  }

  const name =
    first.name?.trim() ||
    first.city?.trim() ||
    first.formatted?.trim() ||
    query;

  return {
    name,
    formatted: first.formatted?.trim() || name,
    coordinates: [first.lon, first.lat],
    placeId: first.place_id ?? `${first.lon},${first.lat}`,
  };
}

function neighborhoodFromProps(props: PlacesFeatureProperties): string {
  return (
    props.suburb?.trim() ||
    props.neighbourhood?.trim() ||
    props.neighborhood?.trim() ||
    props.district?.trim() ||
    props.address_line2?.trim() ||
    props.city?.trim() ||
    ""
  );
}

/** Nearby POIs for a city center + Places category string. */
export async function searchPlacesNearby(
  apiKey: string,
  center: LngLat,
  categories: string,
  options: {
    radiusMeters?: number;
    limit?: number;
    /** Prefer city boundary when geocode returned a place_id. */
    placeId?: string;
  } = {}
): Promise<PlaceHit[]> {
  const [lng, lat] = center;
  const radius = options.radiusMeters ?? 10000;
  const limit = Math.min(Math.max(options.limit ?? 36, 1), 50);

  const url = new URL("https://api.geoapify.com/v2/places");
  url.searchParams.set("categories", categories);
  const placeId = options.placeId?.trim();
  if (placeId && !placeId.includes(",")) {
    url.searchParams.set("filter", `place:${placeId}`);
  } else {
    url.searchParams.set("filter", `circle:${lng},${lat},${radius}`);
  }
  url.searchParams.set("bias", `proximity:${lng},${lat}`);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("lang", "en");
  url.searchParams.set("apiKey", apiKey);

  const response = await fetch(url.toString());
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Geoapify Places failed (${response.status}): ${body}`);
  }

  const data = (await response.json()) as PlacesResponse;
  const hits: PlaceHit[] = [];
  const seen = new Set<string>();

  for (const feature of data.features ?? []) {
    const props = feature.properties;
    if (!props) {
      continue;
    }

    const name =
      props.name?.trim() ||
      props.datasource?.raw?.name?.trim() ||
      "";
    if (!name) {
      continue;
    }

    let lon = props.lon;
    let placeLat = props.lat;
    const geom = feature.geometry?.coordinates;
    if (
      (typeof lon !== "number" || typeof placeLat !== "number") &&
      Array.isArray(geom) &&
      geom.length >= 2 &&
      typeof geom[0] === "number" &&
      typeof geom[1] === "number"
    ) {
      lon = geom[0];
      placeLat = geom[1];
    }

    if (
      typeof lon !== "number" ||
      typeof placeLat !== "number" ||
      !isFiniteCoord(placeLat, lon)
    ) {
      continue;
    }

    const placeId = props.place_id?.trim() || `${lon},${placeLat},${name}`;
    const dedupeKey = name.toLowerCase();
    if (seen.has(dedupeKey)) {
      continue;
    }
    seen.add(dedupeKey);

    hits.push({
      placeId,
      name,
      categoryKeys: Array.isArray(props.categories) ? props.categories : [],
      neighborhood: neighborhoodFromProps(props),
      coordinates: [lon, placeLat],
      distanceMeters:
        typeof props.distance === "number" && Number.isFinite(props.distance)
          ? props.distance
          : null,
    });
  }

  return hits;
}

/** Wikimedia / OSM image from Place Details, if present. */
export async function fetchPlaceDetailsImage(
  apiKey: string,
  placeId: string
): Promise<string | null> {
  const id = placeId.trim();
  if (!id || id.includes(",")) {
    // Synthetic ids from coords are not valid Place Details ids.
    return null;
  }

  const url = new URL("https://api.geoapify.com/v2/place-details");
  url.searchParams.set("id", id);
  url.searchParams.set("apiKey", apiKey);

  const response = await fetch(url.toString());
  if (!response.ok) {
    return null;
  }

  const data = (await response.json()) as PlaceDetailsResponse;
  for (const feature of data.features ?? []) {
    const image = feature.properties?.wiki_and_media?.image?.trim();
    if (image && /^https?:\/\//i.test(image)) {
      return image;
    }
  }
  return null;
}
