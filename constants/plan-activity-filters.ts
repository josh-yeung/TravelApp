import type { ComponentProps } from "react";
import { Ionicons } from "@expo/vector-icons";

export type IoniconName = ComponentProps<typeof Ionicons>["name"];

export interface ActivitySubfilterOption {
  id: string;
  label: string;
  icon: IoniconName;
}

/** Sub-filters for Landmarks / Nightlife / Nature / Shopping (not restaurants). */
export const ACTIVITY_SUBFILTERS: Record<string, ActivitySubfilterOption[]> = {
  landmarks: [
    { id: "museums", label: "Museums", icon: "library-outline" },
    { id: "iconic-sights", label: "Iconic sights", icon: "flag-outline" },
    { id: "historic-sites", label: "Historic sites", icon: "time-outline" },
  ],
  nightlife: [
    { id: "bars", label: "Bars", icon: "wine-outline" },
    { id: "live-music", label: "Live music", icon: "musical-notes-outline" },
    { id: "clubs", label: "Clubs", icon: "disc-outline" },
  ],
  nature: [
    { id: "parks-gardens", label: "Parks & gardens", icon: "leaf-outline" },
    { id: "viewpoints", label: "Viewpoints", icon: "eye-outline" },
    {
      id: "waterfront-beach",
      label: "Waterfront & Beach",
      icon: "boat-outline",
    },
    { id: "trails-hikes", label: "Trails & Hikes", icon: "trail-sign-outline" },
  ],
  shopping: [
    { id: "markets", label: "Markets", icon: "storefront-outline" },
    { id: "boutiques", label: "Boutiques", icon: "shirt-outline" },
    { id: "malls", label: "Malls", icon: "bag-handle-outline" },
  ],
};

export const ACTIVITY_SUBFILTER_SECTION_LABELS: Record<string, string> = {
  landmarks: "Landmark styles",
  nightlife: "Nightlife styles",
  nature: "Nature styles",
  shopping: "Shopping styles",
};

/** Empty selections — no silent bias until the user picks chips. */
export function createEmptyActivityFilterSelections(): Record<string, string[]> {
  return {
    landmarks: [],
    nightlife: [],
    nature: [],
    shopping: [],
  };
}

export function serializeActivityFilterParam(ids: string[]): string {
  return ids.join(",");
}

export function labelsFromActivityFilterIds(
  activityId: string,
  ids: string[]
): string[] {
  const options = ACTIVITY_SUBFILTERS[activityId] ?? [];
  return ids.map((id) => {
    const match = options.find((option) => option.id === id);
    return match?.label ?? id;
  });
}
