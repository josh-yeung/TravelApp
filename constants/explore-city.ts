import type { ImageSourcePropType } from "react-native";

import { getDestinationById } from "@/constants/destinations";

export interface ExploreCityExperience {
  id: string;
  name: string;
  ratingLabel: string;
  category: string;
  neighborhood: string;
  image: ImageSourcePropType;
}

export interface ExploreCityCategory {
  id: string;
  label: string;
}

export interface ExploreCity {
  id: string;
  name: string;
  tagline: string;
  categories: ExploreCityCategory[];
  experiences: ExploreCityExperience[];
}

export const DEFAULT_EXPLORE_CATEGORIES: ExploreCityCategory[] = [
  { id: "popular", label: "Popular" },
  { id: "restaurants", label: "Restaurants" },
  { id: "landmarks", label: "Landmarks" },
  { id: "photo-spots", label: "Photo spots" },
];

/** Maps chip ids to experience.category labels (case-insensitive substring). */
const CATEGORY_MATCHERS: Record<string, RegExp> = {
  restaurants: /restaurant|cafe|food|dining/i,
  landmarks: /attraction|landmark|monument/i,
  "photo-spots": /photo|viewpoint|culture|museum/i,
};

export function experienceMatchesCategory(
  experience: ExploreCityExperience,
  categoryId: string
): boolean {
  if (categoryId === "popular") {
    return true;
  }
  const matcher = CATEGORY_MATCHERS[categoryId];
  if (!matcher) {
    return true;
  }
  return matcher.test(experience.category);
}

const PARIS_CITY: ExploreCity = {
  id: "paris",
  name: "Paris",
  tagline: "Discover the city of lights and wonders.",
  categories: DEFAULT_EXPLORE_CATEGORIES,
  experiences: [
    {
      id: "eiffel-tower",
      name: "Eiffel Tower",
      ratingLabel: "4.9 (12.4k reviews)",
      category: "Attraction",
      neighborhood: "Champ de Mars",
      image: require("../assets/images/explore/city/eiffel-tower.png"),
    },
    {
      id: "louvre-museum",
      name: "Louvre Museum",
      ratingLabel: "4.8 (10.1k reviews)",
      category: "Culture",
      neighborhood: "1st Arrondissement",
      image: require("../assets/images/explore/city/louvre-museum.png"),
    },
  ],
};

const EXPLORE_CITIES: ExploreCity[] = [PARIS_CITY];

/** Stable placeholders so React effects keyed on city identity do not loop. */
const PLACEHOLDER_CITIES = new Map<string, ExploreCity>();

function buildPlaceholderCity(id: string, name: string): ExploreCity {
  const cached = PLACEHOLDER_CITIES.get(id);
  if (cached) {
    return cached;
  }
  const placeholder: ExploreCity = {
    id,
    name,
    tagline: `Discover highlights in ${name}.`,
    categories: DEFAULT_EXPLORE_CATEGORIES,
    experiences: [],
  };
  PLACEHOLDER_CITIES.set(id, placeholder);
  return placeholder;
}

export interface ResolveExploreCityOptions {
  /** Display name for Geoapify search hits that are not in the registry. */
  name?: string;
}

/**
 * Returns curated city content when available; otherwise a placeholder from
 * the shared destination registry (or a free-text name from Explore search).
 */
export function getExploreCityById(
  id: string,
  options?: ResolveExploreCityOptions
): ExploreCity | undefined {
  const curated = EXPLORE_CITIES.find((city) => city.id === id);
  if (curated) {
    return curated;
  }

  const destination = getDestinationById(id);
  if (destination) {
    return buildPlaceholderCity(destination.id, destination.name);
  }

  const name = options?.name?.trim();
  if (name) {
    return buildPlaceholderCity(id, name);
  }

  return undefined;
}
