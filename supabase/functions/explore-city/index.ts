/**
 * explore-city — Browse POIs for an Explore city page
 *
 * Body: { name: string, lat?: number, lng?: number, category?: ExploreCategoryId }
 * Images: Place Details wiki image → Unsplash cascade → curated placeholder
 *
 * Keys stay server-side: GEOAPIFY_API_KEY, UNSPLASH_ACCESS_KEY (optional but recommended).
 */
import "@supabase/functions-js/edge-runtime.d.ts";

import {
  displayCategoryFromKeys,
  isLowValuePlace,
  parseExploreCategoryId,
  placesCategoriesForChip,
  rankPlaceScore,
} from "./categories.ts";
import { CORS_HEADERS, jsonResponse } from "./cors.ts";
import {
  fetchPlaceDetailsImage,
  geocodeCityCenter,
  searchPlacesNearby,
  type LngLat,
  type PlaceHit,
} from "./geoapify.ts";
import {
  categoryFallbackImage,
  searchPhotoCascade,
} from "./unsplash.ts";

const CANDIDATE_LIMIT = 36;
const RESULT_LIMIT = 12;

interface ExploreExperiencePayload {
  id: string;
  name: string;
  category: string;
  neighborhood: string;
  ratingLabel: string;
  imageUrl: string;
  coordinates: LngLat;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseOptionalCoord(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function distanceLabel(meters: number | null): string {
  if (meters == null || !Number.isFinite(meters)) {
    return "Nearby";
  }
  if (meters < 1000) {
    return `${Math.round(meters)} m away`;
  }
  return `${(meters / 1000).toFixed(1)} km away`;
}

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let nextIndex = 0;

  async function worker(): Promise<void> {
    while (nextIndex < items.length) {
      const current = nextIndex;
      nextIndex += 1;
      results[current] = await mapper(items[current], current);
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, Math.max(items.length, 1)) },
    () => worker()
  );
  await Promise.all(workers);
  return results;
}

async function resolveImageUrl(args: {
  geoapifyKey: string;
  unsplashKey: string | null;
  hit: PlaceHit;
  displayCategory: string;
  cityName: string;
}): Promise<string> {
  const fromDetails = await fetchPlaceDetailsImage(
    args.geoapifyKey,
    args.hit.placeId
  );
  if (fromDetails) {
    return fromDetails;
  }

  if (args.unsplashKey) {
    try {
      return await searchPhotoCascade(args.unsplashKey, {
        name: args.hit.name,
        city: args.cityName,
        category: args.displayCategory,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "unsplash failed";
      console.error(`[explore-city] Unsplash for "${args.hit.name}":`, message);
    }
  }

  return categoryFallbackImage(args.displayCategory);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return jsonResponse({ error: "Sign in required" }, 401);
  }

  const geoapifyKey = Deno.env.get("GEOAPIFY_API_KEY");
  if (!geoapifyKey) {
    return jsonResponse(
      {
        error:
          "Missing GEOAPIFY_API_KEY. Set it with: supabase secrets set GEOAPIFY_API_KEY=...",
      },
      500
    );
  }

  const unsplashKey = Deno.env.get("UNSPLASH_ACCESS_KEY") ?? null;

  try {
    const body: unknown = await req.json();
    if (!isRecord(body) || typeof body.name !== "string" || !body.name.trim()) {
      return jsonResponse({ error: "Body must include name: string" }, 400);
    }

    const cityName = body.name.trim();
    const categoryId = parseExploreCategoryId(body.category);
    const lat = parseOptionalCoord(body.lat);
    const lng = parseOptionalCoord(body.lng);

    // Always geocode for a stable city place_id (boundary filter) + display name.
    const geocoded = await geocodeCityCenter(geoapifyKey, cityName);
    if (!geocoded && (lat == null || lng == null)) {
      return jsonResponse(
        { error: `Could not find city "${cityName}"` },
        404
      );
    }

    const center: LngLat =
      lat != null && lng != null
        ? [lng, lat]
        : (geocoded?.coordinates as LngLat);
    const resolvedName = geocoded?.name ?? cityName;
    const cityPlaceId = geocoded?.placeId;

    const placesCategories = placesCategoriesForChip(categoryId);
    const rawHits = await searchPlacesNearby(
      geoapifyKey,
      center,
      placesCategories,
      {
        radiusMeters: 10000,
        limit: CANDIDATE_LIMIT,
        placeId: cityPlaceId,
      }
    );

    const hits = rawHits
      .filter((hit) => !isLowValuePlace(hit.categoryKeys))
      .sort(
        (a, b) =>
          rankPlaceScore(b.categoryKeys, b.distanceMeters) -
          rankPlaceScore(a.categoryKeys, a.distanceMeters)
      )
      .slice(0, RESULT_LIMIT);

    const experiences = await mapPool(hits, 3, async (hit) => {
      const displayCategory = displayCategoryFromKeys(hit.categoryKeys);
      const imageUrl = await resolveImageUrl({
        geoapifyKey,
        unsplashKey,
        hit,
        displayCategory,
        cityName: resolvedName,
      });

      const experience: ExploreExperiencePayload = {
        id: hit.placeId,
        name: hit.name,
        category: displayCategory,
        neighborhood: hit.neighborhood || resolvedName,
        ratingLabel: distanceLabel(hit.distanceMeters),
        imageUrl,
        coordinates: hit.coordinates,
      };
      return experience;
    });

    return jsonResponse({
      city: {
        name: resolvedName,
        tagline: `Discover highlights in ${resolvedName}.`,
        coordinates: center,
      },
      category: categoryId,
      experiences,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "explore-city failed";
    console.error("[explore-city]", message);
    return jsonResponse({ error: message }, 500);
  }
});
