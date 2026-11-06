import { View, Text } from "react-native";

import {
  getMapboxAccessToken,
  isMapboxAvailable,
} from "@/lib/mapbox-available";

interface ProfileWorldMapProps {
  height?: number;
}

function ProfileWorldMapFallback({
  height = 200,
  reason,
}: ProfileWorldMapProps & { reason: string }) {
  return (
    <View
      className="w-full items-center justify-center overflow-hidden rounded-2xl bg-[#e5efe9] px-4"
      style={{ height }}
    >
      <Text className="text-center text-sm font-poppins-medium text-forest">
        {reason}
      </Text>
    </View>
  );
}

/**
 * Interactive Mapbox world map with a countries fill layer.
 * Lazily loads the native module so Expo Go shows a fallback instead of crashing.
 */
export function ProfileWorldMap(props: ProfileWorldMapProps) {
  if (!isMapboxAvailable()) {
    return (
      <ProfileWorldMapFallback
        {...props}
        reason="Map requires a custom Dev Client — run: npx expo run:android"
      />
    );
  }

  if (!getMapboxAccessToken()) {
    return (
      <ProfileWorldMapFallback
        {...props}
        reason="Set EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN (pk.…)"
      />
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports -- lazy load avoids Expo Go TurboModule crash
  const { ProfileWorldMapImpl } =
    require("./profile-world-map-impl") as typeof import("./profile-world-map-impl");

  return <ProfileWorldMapImpl {...props} />;
}
