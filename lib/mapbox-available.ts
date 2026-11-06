import { Platform, TurboModuleRegistry } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";

/**
 * Mapbox (@rnmapbox/maps) ships custom native code and is unavailable in Expo Go.
 * Use a custom Expo Dev Client (`npx expo run:android` / `run:ios`) for real maps.
 */
export function isMapboxAvailable(): boolean {
  if (Platform.OS === "web") {
    return false;
  }

  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    return false;
  }

  try {
    // Module names vary by @rnmapbox/maps version; any one means the native SDK linked.
    return (
      TurboModuleRegistry.get("RNMBXModule") != null ||
      TurboModuleRegistry.get("RNMBXCameraModule") != null ||
      TurboModuleRegistry.get("RNMBXShapeSourceModule") != null
    );
  } catch {
    return false;
  }
}

export function getMapboxAccessToken(): string | null {
  const token = process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN;
  if (typeof token !== "string" || token.trim().length === 0) {
    return null;
  }
  if (token.startsWith("your-") || !token.startsWith("pk.")) {
    return null;
  }
  return token.trim();
}
