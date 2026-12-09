import { ensureAnonSession } from "@/lib/ensure-anon-session";
import { supabase } from "@/lib/supabase";
import type {
  ExploreCityExperienceDto,
  ExploreCityRequest,
  ExploreCityResponse,
  ExploreCategoryId,
} from "@/types/explore-city";

/**
 * App → Edge bridge for Explore city POIs.
 * Geoapify + Unsplash keys stay on the server.
 */

export class ExploreCityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ExploreCityError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isLngLat(value: unknown): value is [number, number] {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    typeof value[0] === "number" &&
    typeof value[1] === "number" &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1])
  );
}

function isExperience(value: unknown): value is ExploreCityExperienceDto {
  if (!isRecord(value)) {
    return false;
  }
  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.category === "string" &&
    typeof value.neighborhood === "string" &&
    typeof value.ratingLabel === "string" &&
    typeof value.imageUrl === "string" &&
    isLngLat(value.coordinates)
  );
}

function errorMessageFromBody(data: unknown): string | null {
  if (!isRecord(data) || typeof data.error !== "string") {
    return null;
  }
  return data.error;
}

function assertResponse(data: unknown): ExploreCityResponse {
  if (!isRecord(data)) {
    throw new ExploreCityError("Unexpected explore-city response");
  }

  const message = errorMessageFromBody(data);
  if (message) {
    throw new ExploreCityError(message);
  }

  if (
    !isRecord(data.city) ||
    typeof data.city.name !== "string" ||
    typeof data.city.tagline !== "string" ||
    !isLngLat(data.city.coordinates) ||
    typeof data.category !== "string" ||
    !Array.isArray(data.experiences)
  ) {
    throw new ExploreCityError("explore-city response missing city or experiences");
  }

  return {
    city: {
      name: data.city.name,
      tagline: data.city.tagline,
      coordinates: data.city.coordinates,
    },
    category: data.category as ExploreCategoryId,
    experiences: data.experiences.filter(isExperience),
  };
}

export async function fetchExploreCity(
  request: ExploreCityRequest
): Promise<ExploreCityResponse> {
  await ensureAnonSession();

  const body: Record<string, unknown> = {
    name: request.name.trim(),
  };
  if (typeof request.lat === "number" && Number.isFinite(request.lat)) {
    body.lat = request.lat;
  }
  if (typeof request.lng === "number" && Number.isFinite(request.lng)) {
    body.lng = request.lng;
  }
  if (request.category) {
    body.category = request.category;
  }

  const { data, error } = await supabase.functions.invoke<unknown>(
    "explore-city",
    { body }
  );

  if (error) {
    const fromBody = errorMessageFromBody(data);
    throw new ExploreCityError(fromBody ?? error.message);
  }

  return assertResponse(data);
}
