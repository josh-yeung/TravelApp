/**
 * generate-trip — Two-Brain itinerary builder (Edge-friendly)
 *
 * Caps: max 6 days × 2 spots, lighter Gemini, Geoapify with concurrency 3.
 * Multi-city: region expand → geo-order → even day split → per-city Brain 1/2.
 * Titles from wizard destinations; cover + POI photos via Unsplash cascade.
 */
import "@supabase/functions-js/edge-runtime.d.ts";

import { assembleResponse, stopImageKey } from "./assemble.ts";
import { CORS_HEADERS, jsonResponse } from "./cors.ts";
import { generateDraftItinerary } from "./gemini.ts";
import { geocodeCityCenter, resolveStop } from "./geoapify.ts";
import {
  GEOCODE_CONCURRENCY,
  MAX_SPOTS_PER_DAY,
  MAX_TRIP_DAYS,
  mapPool,
} from "./limits.ts";
import { persistGeneratedTrip } from "./persist.ts";
import {
  coverSearchQuery,
  destinationTitle,
  searchPhoto,
  searchPhotoCascade,
} from "./unsplash.ts";
import { parseGenerateTripRequest } from "./validate.ts";
import type { GeminiDraftStop, GeoapifyHit, LngLat } from "./types.ts";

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

  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  const geoapifyKey = Deno.env.get("GEOAPIFY_API_KEY");
  const unsplashKey = Deno.env.get("UNSPLASH_ACCESS_KEY");
  if (!geminiKey || !geoapifyKey || !unsplashKey) {
    return jsonResponse(
      {
        error:
          "Missing GEMINI_API_KEY, GEOAPIFY_API_KEY, or UNSPLASH_ACCESS_KEY. Set them with: supabase secrets set GEMINI_API_KEY=... GEOAPIFY_API_KEY=... UNSPLASH_ACCESS_KEY=...",
      },
      500
    );
  }

  try {
    const body: unknown = await req.json();
    const request = parseGenerateTripRequest(body);

    const { draft, cities } = await generateDraftItinerary(geminiKey, request);
    const primaryCity =
      cities[0]?.trim() ||
      draft.destinationLabel.trim() ||
      "city";

    const center: LngLat = await geocodeCityCenter(geoapifyKey, primaryCity);

    /** Cache one city-center geocode per city label for distance checks. */
    const cityCenterCache = new Map<string, LngLat>();
    cityCenterCache.set(primaryCity.toLowerCase(), center);

    async function centerForCity(cityLabel: string): Promise<LngLat> {
      const key = cityLabel.trim().toLowerCase();
      const cached = cityCenterCache.get(key);
      if (cached) {
        return cached;
      }
      const resolved = await geocodeCityCenter(geoapifyKey, cityLabel);
      cityCenterCache.set(key, resolved);
      return resolved;
    }

    const outcomes = await mapPool(
      draft.stops,
      GEOCODE_CONCURRENCY,
      async (stop) => {
        const cityLabel = stop.city?.trim() || primaryCity;
        try {
          const cityCenter = await centerForCity(cityLabel);
          const hit = await resolveStop(
            geoapifyKey,
            stop.name,
            stop.address,
            cityLabel,
            cityCenter
          );
          return { stop, hit, cityLabel } as {
            stop: GeminiDraftStop;
            hit: GeoapifyHit | null;
            cityLabel: string;
          };
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "unknown geocode error";
          console.error(`Geoapify failed for "${stop.name}":`, message);
          return { stop, hit: null, cityLabel };
        }
      }
    );

    const verified: Array<{ stop: GeminiDraftStop; hit: GeoapifyHit }> = [];
    const dropped: string[] = [];
    for (const outcome of outcomes) {
      if (outcome.hit) {
        verified.push({ stop: outcome.stop, hit: outcome.hit });
      } else {
        dropped.push(
          outcome.stop.city
            ? `${outcome.stop.name} (${outcome.stop.city})`
            : outcome.stop.name
        );
      }
    }

    if (verified.length === 0) {
      return jsonResponse(
        {
          error: "No stops could be verified with Geoapify",
          dropped,
          cities,
        },
        422
      );
    }

    const title = destinationTitle(request.destinations);

    const coverImage = await searchPhoto(
      unsplashKey,
      coverSearchQuery(request.destinations),
      "regular"
    );

    const spotImageEntries = await mapPool(
      verified,
      GEOCODE_CONCURRENCY,
      async (item, index) => {
        const cityLabel = item.stop.city?.trim() || primaryCity;
        const result = await searchPhotoCascade(unsplashKey, {
          name: item.stop.name,
          city: cityLabel,
          category: item.stop.category,
          size: "small",
        });
        console.log(
          `Unsplash POI "${item.stop.name}" (${cityLabel}): tier=${result.tier}`
        );
        return { key: stopImageKey(item.stop, index), url: result.url };
      }
    );

    const spotImages: Record<string, string> = {};
    for (const entry of spotImageEntries) {
      spotImages[entry.key] = entry.url;
    }

    const payload = assembleResponse({
      draft,
      verified,
      center,
      transitIds: request.transitIds,
      title,
      coverImage,
      spotImages,
    });

    await persistGeneratedTrip(authHeader, payload);

    return jsonResponse({
      ...payload,
      meta: {
        draftStopCount: draft.stops.length,
        verifiedStopCount: verified.length,
        dropped,
        cities,
        caps: {
          maxDays: MAX_TRIP_DAYS,
          maxSpotsPerDay: MAX_SPOTS_PER_DAY,
          geocodeConcurrency: GEOCODE_CONCURRENCY,
        },
        attribution: "Powered by Geoapify · Photos via Unsplash",
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("generate-trip error:", message);
    const status = message.includes("Sign in required")
      ? 401
      : message.includes("must be") || message.includes("required")
        ? 400
        : 500;
    return jsonResponse({ error: message }, status);
  }
});
