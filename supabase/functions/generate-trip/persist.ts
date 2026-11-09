import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";
import type { GenerateTripResponse } from "./types.ts";

/**
 * Persist assembled trip under the calling user (RLS via their JWT).
 */
export async function persistGeneratedTrip(
  authHeader: string,
  payload: GenerateTripResponse
): Promise<void> {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_ANON_KEY in Edge runtime");
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new Error("Sign in required");
  }

  const imageUrl =
    typeof payload.trip.image === "string" ? payload.trip.image : null;

  const { error: insertError } = await supabase.from("trips").insert({
    id: payload.trip.id,
    user_id: user.id,
    title: payload.trip.title,
    date_range: payload.trip.dateRange,
    start_date: payload.trip.startDate,
    end_date: payload.trip.endDate,
    image_url: imageUrl,
    center_lng: payload.trip.center[0],
    center_lat: payload.trip.center[1],
    geo: payload.geo,
  });

  if (insertError) {
    throw new Error(`Failed to save trip: ${insertError.message}`);
  }
}
