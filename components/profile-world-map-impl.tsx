import { useMemo } from "react";
import { View } from "react-native";
import Mapbox, {
  Camera,
  FillLayer,
  LineLayer,
  MapView,
  ShapeSource,
} from "@rnmapbox/maps";
import type { FeatureCollection } from "geojson";

import countriesGeoJSON from "@/assets/geo/countries.json";
import { normalizeCountriesGeoJSON } from "@/lib/countries-catalog";
import { getMapboxAccessToken } from "@/lib/mapbox-available";
import { useVisitedCountries } from "@/lib/visited-countries";

const FOREST = "#44655A";
const UNVISITED = "#d5ddd8";

/** Blank light canvas so country fills are the only basemap content. */
const BLANK_STYLE = JSON.stringify({
  version: 8,
  name: "profile-blank",
  sources: {},
  layers: [
    {
      id: "background",
      type: "background",
      paint: {
        "background-color": "#F7FAFB",
      },
    },
  ],
});

const countriesData = normalizeCountriesGeoJSON(
  countriesGeoJSON as FeatureCollection
);

function buildVisitedFillColor(
  visitedCountries: string[]
): string | readonly [string, ...unknown[]] {
  if (visitedCountries.length === 0) {
    return UNVISITED;
  }

  return [
    "case",
    ["in", ["get", "iso"], ["literal", visitedCountries]],
    FOREST,
    UNVISITED,
  ] as const;
}

interface ProfileWorldMapImplProps {
  height?: number;
}

const token = getMapboxAccessToken();
if (token) {
  Mapbox.setAccessToken(token);
}

/**
 * Native Mapbox profile world map — only require this when
 * `isMapboxAvailable()` is true (custom Expo Dev Client).
 */
export function ProfileWorldMapImpl({
  height = 200,
}: ProfileWorldMapImplProps) {
  const visitedCountries = useVisitedCountries();
  const fillColor = useMemo(
    () => buildVisitedFillColor(visitedCountries),
    [visitedCountries]
  );

  return (
    <View className="w-full overflow-hidden rounded-2xl" style={{ height }}>
      <MapView
        style={{ flex: 1 }}
        styleJSON={BLANK_STYLE}
        logoEnabled={false}
        attributionEnabled={false}
        compassEnabled={false}
        scaleBarEnabled={false}
      >
        <Camera
          centerCoordinate={[10, 20]}
          zoomLevel={0.8}
          minZoomLevel={0}
          maxZoomLevel={6}
          animationDuration={0}
        />
        <ShapeSource id="visited-countries" shape={countriesData}>
          <FillLayer
            id="visited-countries-fill"
            style={{
              fillColor: fillColor as never,
              fillOpacity: 1,
            }}
          />
          <LineLayer
            id="visited-countries-outline"
            style={{
              lineColor: "#c5c9ac",
              lineWidth: 0.6,
              lineOpacity: 0.9,
            }}
          />
        </ShapeSource>
      </MapView>
    </View>
  );
}
