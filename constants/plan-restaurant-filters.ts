import type { ImageSourcePropType } from "react-native";

import type { IoniconName } from "@/constants/plan-activity-filters";

/** Cuisine chips use Ionicons (consistent across the full list). */
export interface PlanCuisineOption {
  id: string;
  label: string;
  icon: IoniconName;
}

/** Dining-style chips keep Figma SVG assets. */
export interface PlanFilterOption {
  id: string;
  label: string;
  icon: ImageSourcePropType;
  iconWidth: number;
  iconHeight: number;
}

export const RESTAURANT_CUISINES: PlanCuisineOption[] = [
  { id: "french", label: "French", icon: "wine-outline" },
  { id: "italian", label: "Italian", icon: "pizza-outline" },
  { id: "japanese", label: "Japanese", icon: "fish-outline" },
  { id: "english", label: "English", icon: "cafe-outline" },
  { id: "mexican", label: "Mexican", icon: "flame-outline" },
  { id: "thai", label: "Thai", icon: "leaf-outline" },
  { id: "indian", label: "Indian", icon: "sunny-outline" },
  { id: "chinese", label: "Chinese", icon: "restaurant-outline" },
  { id: "mediterranean", label: "Mediterranean", icon: "boat-outline" },
  { id: "american", label: "American", icon: "fast-food-outline" },
  { id: "korean", label: "Korean", icon: "nutrition-outline" },
  { id: "spanish", label: "Spanish", icon: "egg-outline" },
];

export const RESTAURANT_DINING_STYLES: PlanFilterOption[] = [
  {
    id: "fine-dining",
    label: "Fine Dining",
    icon: require("../assets/images/plan/what/restaurants/fine-dining.svg"),
    iconWidth: 15,
    iconHeight: 15,
  },
  {
    id: "local-favourites",
    label: "Local Favourites",
    icon: require("../assets/images/plan/what/restaurants/local-favourites.svg"),
    iconWidth: 21,
    iconHeight: 15,
  },
  {
    id: "rooftop",
    label: "Rooftop",
    icon: require("../assets/images/plan/what/restaurants/rooftop.svg"),
    iconWidth: 15,
    iconHeight: 15,
  },
];

/** No silent cuisine/dining bias until the user selects chips. */
export const DEFAULT_SELECTED_CUISINE_IDS: string[] = [];
export const DEFAULT_SELECTED_DINING_STYLE_IDS: string[] = [];
