import { useMemo } from "react";
import { View } from "react-native";
import Mapbox, {
  Camera,
  CircleLayer,
  MapView,
  ShapeSource,
} from "@rnmapbox/maps";
import type { FeatureCollection, Point } from "geojson";

import type { LngLat, TripSpot } from "@/constants/trip-itineraries";
import { getMapboxAccessToken } from "@/lib/mapbox-available";

const LIME = "#8DE175";
const OLIVE = "#536600";

/** Mapbox Streets — detailed city basemap for trip day views. */
const MAP_STYLE = "mapbox://styles/mapbox/streets-v12";

interface TripDayMapImplProps {
  center: LngLat;
  spots: TripSpot[];
}

function spotsToGeoJSON(spots: TripSpot[]): FeatureCollection<Point> {
  return {
    type: "FeatureCollection",
    features: spots.map((spot) => ({
      type: "Feature",
      properties: { id: spot.id, name: spot.name },
      geometry: {
        type: "Point",
        coordinates: spot.coordinates,
      },
    })),
  };
}

/**
 * Returns Camera bounds { ne, sw } padded around spot coordinates.
 * Mapbox Camera expects northeast and southwest corners.
 */
function cameraBoundsFromSpots(
  spots: TripSpot[]
): { ne: [number, number]; sw: [number, number] } | null {
  if (spots.length === 0) {
    return null;
  }

  let minLng = spots[0].coordinates[0];
  let maxLng = spots[0].coordinates[0];
  let minLat = spots[0].coordinates[1];
  let maxLat = spots[0].coordinates[1];

  for (const spot of spots) {
    const [lng, lat] = spot.coordinates;
    minLng = Math.min(minLng, lng);
    maxLng = Math.max(maxLng, lng);
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
  }

  const padLng = Math.max((maxLng - minLng) * 0.35, 0.01);
  const padLat = Math.max((maxLat - minLat) * 0.35, 0.01);

  return {
    ne: [maxLng + padLng, maxLat + padLat],
    sw: [minLng - padLng, minLat - padLat],
  };
}

const token = getMapboxAccessToken();
if (token) {
  Mapbox.setAccessToken(token);
}

/**
 * Native Mapbox implementation — only require this when
 * `isMapboxAvailable()` is true (custom Expo Dev Client).
 */
export function TripDayMapImpl({ center, spots }: TripDayMapImplProps) {
  const geojson = useMemo(() => spotsToGeoJSON(spots), [spots]);
  const bounds = useMemo(() => cameraBoundsFromSpots(spots), [spots]);

  return (
    <View className="absolute inset-0">
      <MapView
        style={{ flex: 1 }}
        styleURL={MAP_STYLE}
        logoEnabled={false}
        attributionEnabled
        compassEnabled={false}
        scaleBarEnabled={false}
      >
        {bounds ? (
          <Camera
            key={`${spots.map((s) => s.id).join("-")}-bounds`}
            bounds={bounds}
            padding={{
              paddingTop: 80,
              paddingBottom: 160,
              paddingLeft: 40,
              paddingRight: 40,
            }}
            maxZoomLevel={16}
            animationDuration={0}
          />
        ) : (
          <Camera
            key={`${center[0]}-${center[1]}-center`}
            centerCoordinate={center}
            zoomLevel={12}
            maxZoomLevel={16}
            animationDuration={0}
          />
        )}
        <ShapeSource id="trip-day-spots" shape={geojson}>
          <CircleLayer
            id="trip-day-spots-halo"
            style={{
              circleRadius: 14,
              circleColor: LIME,
              circleOpacity: 0.35,
            }}
          />
          <CircleLayer
            id="trip-day-spots-fill"
            style={{
              circleRadius: 8,
              circleColor: OLIVE,
              circleStrokeWidth: 2,
              circleStrokeColor: LIME,
            }}
          />
        </ShapeSource>
      </MapView>
    </View>
  );
}
