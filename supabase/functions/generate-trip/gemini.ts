import { MAX_TOTAL_STOPS, countInclusiveDays } from "./limits.ts";
import type { GeminiDraftItinerary, GenerateTripRequest } from "./types.ts";

/** Lighter model = less memory / faster on free Edge workers. */
const GEMINI_MODEL = "gemini-3.5-flash-lite";

function buildPrompt(request: GenerateTripRequest): string {
  const destination = request.destinations[0] ?? "city";
  const dayCount = countInclusiveDays(request.startDate, request.endDate);
  const totalStops = Math.min(
    dayCount * request.spotsPerDay,
    MAX_TOTAL_STOPS
  );

  return `Travel planner. Return ONLY compact JSON (no markdown).

City: ${destination}
Dates: ${request.startDate}..${request.endDate} (${dayCount} days)
Spots/day: ${request.spotsPerDay} (max ${totalStops} stops total)
Budget vibe USD: ${request.budget}
Vibes: ${(request.cuisines ?? []).slice(0, 3).join(",") || "any"}

Schema:
{"title":"string","destinationLabel":"string","startDate":"YYYY-MM-DD","endDate":"YYYY-MM-DD","stops":[{"name":"string","address":"string|null","category":"string","day":1,"approxTime":"10:00"}]}

Rules: real places in ${destination}; short names; day 1..${dayCount}; exactly ~${request.spotsPerDay}/day; categories Attraction|Cafe|Museum|Park|Restaurant.`;
}

function extractJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("{")) {
    return trimmed;
  }
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start >= 0 && end > start) {
    return trimmed.slice(start, end + 1);
  }
  return trimmed;
}

function isDraft(value: unknown): value is GeminiDraftItinerary {
  if (!value || typeof value !== "object") {
    return false;
  }
  const obj = value as Record<string, unknown>;
  if (
    typeof obj.title !== "string" ||
    typeof obj.destinationLabel !== "string" ||
    typeof obj.startDate !== "string" ||
    typeof obj.endDate !== "string" ||
    !Array.isArray(obj.stops)
  ) {
    return false;
  }
  return obj.stops.every((stop) => {
    if (!stop || typeof stop !== "object") {
      return false;
    }
    const s = stop as Record<string, unknown>;
    return (
      typeof s.name === "string" &&
      (typeof s.address === "string" || s.address === null) &&
      typeof s.category === "string" &&
      typeof s.day === "number"
    );
  });
}

export async function generateDraftItinerary(
  apiKey: string,
  request: GenerateTripRequest
): Promise<GeminiDraftItinerary> {
  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent` +
    `?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: buildPrompt(request) }] }],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 1024,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Gemini request failed (${response.status}): ${body}`);
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };

  const text = payload.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new Error("Gemini returned an empty itinerary");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJsonText(text));
  } catch {
    throw new Error("Gemini returned invalid JSON");
  }

  if (!isDraft(parsed)) {
    throw new Error("Gemini JSON did not match expected itinerary shape");
  }

  const cappedStops = parsed.stops
    .filter((s) => s.name.trim().length > 0)
    .slice(0, MAX_TOTAL_STOPS);

  return {
    title: parsed.title,
    destinationLabel: parsed.destinationLabel,
    startDate: request.startDate,
    endDate: request.endDate,
    stops: cappedStops,
  };
}
