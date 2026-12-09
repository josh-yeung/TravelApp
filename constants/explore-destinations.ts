import type { ImageSourcePropType } from "react-native";

import { DESTINATIONS } from "@/constants/destinations";

export type ExploreCardVariant = "featured" | "region";

export interface ExploreDestination {
  id: string;
  name: string;
  /** Region label shown on featured cards (e.g. ASIA). */
  region?: string;
  image: ImageSourcePropType;
}

export interface ExploreSectionData {
  id: string;
  title: string;
  variant: ExploreCardVariant;
  destinations: ExploreDestination[];
}

export const POPULAR_DESTINATIONS: ExploreDestination[] = [
  {
    id: DESTINATIONS.tokyo.id,
    name: DESTINATIONS.tokyo.name,
    region: "ASIA",
    image: require("../assets/images/explore/tokyo-popular.png"),
  },
  {
    id: DESTINATIONS.nyc.id,
    name: DESTINATIONS.nyc.name,
    region: "USA",
    image: require("../assets/images/explore/nyc-popular.png"),
  },
  {
    id: DESTINATIONS.paris.id,
    name: DESTINATIONS.paris.name,
    region: "EUROPE",
    image: require("../assets/images/explore/paris-popular.png"),
  },
];

export const EUROPE_DESTINATIONS: ExploreDestination[] = [
  {
    id: DESTINATIONS.london.id,
    name: DESTINATIONS.london.name,
    image: require("../assets/images/explore/london.png"),
  },
  {
    id: DESTINATIONS.rome.id,
    name: DESTINATIONS.rome.name,
    image: require("../assets/images/explore/rome.png"),
  },
  {
    id: DESTINATIONS.barcelona.id,
    name: DESTINATIONS.barcelona.name,
    image: require("../assets/images/explore/barcelona.png"),
  },
];

export const ASIA_DESTINATIONS: ExploreDestination[] = [
  {
    id: DESTINATIONS.tokyo.id,
    name: DESTINATIONS.tokyo.name,
    image: require("../assets/images/explore/tokyo-asia.png"),
  },
  {
    id: DESTINATIONS.beijing.id,
    name: DESTINATIONS.beijing.name,
    image: require("../assets/images/explore/beijing.png"),
  },
];

export const EXPLORE_SECTIONS: ExploreSectionData[] = [
  {
    id: "popular",
    title: "Popular Destinations",
    variant: "featured",
    destinations: POPULAR_DESTINATIONS,
  },
  {
    id: "europe",
    title: "Europe",
    variant: "region",
    destinations: EUROPE_DESTINATIONS,
  },
  {
    id: "asia",
    title: "Asia",
    variant: "region",
    destinations: ASIA_DESTINATIONS,
  },
];
