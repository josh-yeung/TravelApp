import { View, Text } from "react-native";

import type { LngLat, TripSpot } from "@/constants/trip-itineraries";
import {
  getMapboxAccessToken,
  isMapboxAvailable,
} from "@/lib/mapbox-available";

interface TripDayMapProps {
  center: LngLat;
  spots: TripSpot[];
}

function TripDayMapFallback({
  spots,
  reason,
}: TripDayMapProps & { reason: string }) {
  return (
    <View className="absolute inset-0 items-center justify-center bg-[#e5efe9] px-6">
      <Text className="text-center text-sm font-poppins-medium text-forest">
        Map ({spots.length} spots) — {reason}
      </Text>
    </View>
  );
}

/**
 * Full-bleed trip-day map on Mapbox. Lazily loads native Mapbox so Expo Go
 * shows a fallback instead of crashing on missing native modules.
 */
export function TripDayMap(props: TripDayMapProps) {
  if (!isMapboxAvailable()) {
    return (
      <TripDayMapFallback
        {...props}
        reason="rebuild with npx expo run:android (Expo Go cannot load Mapbox)"
      />
    );
  }

  if (!getMapboxAccessToken()) {
    return (
      <TripDayMapFallback
        {...props}
        reason="set EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN (pk.…)"
      />
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy load avoids Expo Go TurboModule crash
  const { TripDayMapImpl } =
    require("./trip-day-map-impl") as typeof import("./trip-day-map-impl");

  return <TripDayMapImpl {...props} />;
}
