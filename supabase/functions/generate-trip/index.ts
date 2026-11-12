/**
 * generate-trip — slim Two-Brain itinerary builder (Edge-friendly)
 *
 * Caps: max 3 days × 2 spots, lighter Gemini, Geoapify with concurrency 3.
 * Titles from wizard destinations; cover + POI photos via Unsplash Search.
 */
import "@supabase/functions-js/edge-runtime.d.ts";

import { assembleResponse, stopImageKey } from "./assemble.ts";
import { CORS_HEADERS, jsonResponse } from "./cors.ts";
import { generateDraftItinerary } from "./gemini.ts";
import { geocodeCityCenter, resolveStop } from "./geoapify.ts";
import { GEOCODE_CONCURRENCY, mapPool } from "./limits.ts";
import { persistGeneratedTrip } from "./persist.ts";
import {
  coverSearchQuery,
  destinationTitle,
  searchPhoto,
} from "./unsplash.ts";
import { parseGenerateTripRequest } from "./validate.ts";
import type { GeminiDraftStop, GeoapifyHit } from "./types.ts";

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

    const draft = await generateDraftItinerary(geminiKey, request);
    const cityLabel =
      request.destinations[0]?.trim() ||
      draft.destinationLabel.trim() ||
      "city";

    const center = await geocodeCityCenter(geoapifyKey, cityLabel);

    const outcomes = await mapPool(
      draft.stops,
      GEOCODE_CONCURRENCY,
      async (stop) => {
        try {
          const hit = await resolveStop(
            geoapifyKey,
            stop.name,
            stop.address,
            cityLabel
          );
          return { stop, hit } as {
            stop: GeminiDraftStop;
            hit: GeoapifyHit | null;
          };
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "unknown geocode error";
          console.error(`Geoapify failed for "${stop.name}":`, message);
          return { stop, hit: null };
        }
      }
    );

    const verified: Array<{ stop: GeminiDraftStop; hit: GeoapifyHit }> = [];
    const dropped: string[] = [];
    for (const outcome of outcomes) {
      if (outcome.hit) {
        verified.push({ stop: outcome.stop, hit: outcome.hit });
      } else {
        dropped.push(outcome.stop.name);
      }
    }

    if (verified.length === 0) {
      return jsonResponse(
        {
          error: "No stops could be verified with Geoapify",
          dropped,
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
        const query = `${item.stop.name} ${cityLabel}`;
        const url = await searchPhoto(unsplashKey, query, "small");
        return { key: stopImageKey(item.stop, index), url };
      }
    );

    const spotImages: Record<string, string> = {};
    for (const entry of spotImageEntries) {
      if (entry.url) {
        spotImages[entry.key] = entry.url;
      }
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
        caps: { maxDays: 3, maxSpotsPerDay: 2, geocodeConcurrency: 3 },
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
