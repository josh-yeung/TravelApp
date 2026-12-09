/**
 * geocode-place — Place lookup for Plan How + Explore search
 *
 * Actions:
 * - autocomplete: typed text → Geoapify place suggestions
 *   Optional body.type (e.g. "city") — Explore uses city-only; Plan How omits it
 * - reverse: GPS lat/lng → formatted place label
 *
 * GEOAPIFY_API_KEY stays server-side (same secret as generate-trip).
 */
import "@supabase/functions-js/edge-runtime.d.ts";

import { CORS_HEADERS, jsonResponse } from "./cors.ts";
import {
  autocompletePlaces,
  parseAutocompleteType,
  reverseGeocode,
} from "./geoapify.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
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

  try {
    const body: unknown = await req.json();
    if (!isRecord(body) || typeof body.action !== "string") {
      return jsonResponse(
        { error: 'Body must include action: "autocomplete" | "reverse"' },
        400
      );
    }

    if (body.action === "autocomplete") {
      const text = typeof body.text === "string" ? body.text : "";
      const limit =
        typeof body.limit === "number" && Number.isFinite(body.limit)
          ? body.limit
          : 6;
      const type = parseAutocompleteType(body.type);
      const suggestions = await autocompletePlaces(
        geoapifyKey,
        text,
        limit,
        type
      );
      return jsonResponse({ suggestions });
    }

    if (body.action === "reverse") {
      const lat = typeof body.lat === "number" ? body.lat : NaN;
      const lng =
        typeof body.lng === "number"
          ? body.lng
          : typeof body.lon === "number"
            ? body.lon
            : NaN;
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return jsonResponse(
          { error: "reverse requires numeric lat and lng" },
          400
        );
      }
      const place = await reverseGeocode(geoapifyKey, lat, lng);
      if (!place) {
        return jsonResponse(
          { error: "Could not resolve that location" },
          404
        );
      }
      return jsonResponse({ place });
    }

    return jsonResponse(
      { error: `Unknown action: ${body.action}` },
      400
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "geocode-place failed";
    console.error("[geocode-place]", message);
    return jsonResponse({ error: message }, 500);
  }
});
