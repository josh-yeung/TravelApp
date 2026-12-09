import type { ImageSourcePropType } from "react-native";

import { DESTINATIONS } from "@/constants/destinations";
import type { Destination, DestinationKind } from "@/types/destination";

export type PlanDestinationKind = DestinationKind;

export interface PlanDestination extends Destination {
  image: ImageSourcePropType;
}

export const TRENDING_DESTINATIONS: PlanDestination[] = [
  {
    ...DESTINATIONS.tokyo,
    image: require("../assets/images/plan/tokyo.png"),
  },
  {
    ...DESTINATIONS.paris,
    image: require("../assets/images/plan/paris.png"),
  },
  {
    ...DESTINATIONS.rome,
    image: require("../assets/images/plan/rome.png"),
  },
  {
    ...DESTINATIONS.balkans,
    image: require("../assets/images/plan/balkans.png"),
  },
];

export const SAVED_DESTINATIONS: PlanDestination[] = [
  {
    ...DESTINATIONS.caribbean,
    image: require("../assets/images/plan/caribbean.png"),
  },
  {
    ...DESTINATIONS["middle-east"],
    image: require("../assets/images/plan/middle-east.png"),
  },
  {
    ...DESTINATIONS.istanbul,
    image: require("../assets/images/plan/istanbul.png"),
  },
  {
    ...DESTINATIONS["east-asia"],
    image: require("../assets/images/plan/east-asia.png"),
  },
];

export function filterDestinations(
  destinations: PlanDestination[],
  query: string
): PlanDestination[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return destinations;
  }
  return destinations.filter(
    (destination) =>
      destination.name.toLowerCase().includes(normalized) ||
      destination.region.toLowerCase().includes(normalized)
  );
}
