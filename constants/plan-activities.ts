import type { ImageSourcePropType } from "react-native";

export interface PlanActivity {
  id: string;
  label: string;
  icon: ImageSourcePropType;
  iconWidth: number;
  iconHeight: number;
}

/** 0 = skip category; 3 = lean hard into it when generating. */
export type ActivityInterestLevel = 0 | 1 | 2 | 3;

export interface ActivityInterestOption {
  value: ActivityInterestLevel;
  label: string;
}

export const ACTIVITY_INTEREST_OPTIONS: ActivityInterestOption[] = [
  { value: 0, label: "None" },
  { value: 1, label: "Low" },
  { value: 2, label: "Med" },
  { value: 3, label: "High" },
];

export const PLAN_ACTIVITIES: PlanActivity[] = [
  {
    id: "landmarks",
    label: "Landmarks",
    icon: require("../assets/images/plan/what/landmarks.svg"),
    iconWidth: 22,
    iconHeight: 18,
  },
  {
    id: "restaurants",
    label: "Restaurants",
    icon: require("../assets/images/plan/what/restaurants.svg"),
    iconWidth: 15,
    iconHeight: 20,
  },
  {
    id: "nightlife",
    label: "Nightlife",
    icon: require("../assets/images/plan/what/nightlife.svg"),
    iconWidth: 21,
    iconHeight: 15,
  },
  {
    id: "nature",
    label: "Nature",
    icon: require("../assets/images/plan/what/nature.svg"),
    iconWidth: 24,
    iconHeight: 20,
  },
  {
    id: "shopping",
    label: "Shopping",
    icon: require("../assets/images/plan/what/shopping.svg"),
    iconWidth: 16,
    iconHeight: 20,
  },
];

/** Mild defaults; restaurants slightly higher to keep the food-first bias. */
export function createDefaultActivityLevels(): Record<
  string,
  ActivityInterestLevel
> {
  return {
    landmarks: 1,
    restaurants: 2,
    nightlife: 1,
    nature: 1,
    shopping: 1,
  };
}

export function serializeActivityLevels(
  levels: Record<string, ActivityInterestLevel>
): string {
  return PLAN_ACTIVITIES.map(
    (activity) => `${activity.id}:${levels[activity.id] ?? 0}`
  ).join(",");
}

export function hasAnyActivityInterest(
  levels: Record<string, ActivityInterestLevel>
): boolean {
  return PLAN_ACTIVITIES.some((activity) => (levels[activity.id] ?? 0) > 0);
}

function toInterestLevel(value: number): ActivityInterestLevel {
  if (value <= 0) {
    return 0;
  }
  if (value === 1) {
    return 1;
  }
  if (value === 2) {
    return 2;
  }
  return 3;
}

/** Parse `landmarks:1,restaurants:2,...` from plan route params. */
export function parseActivityLevelsCsv(
  raw: string
): Record<string, ActivityInterestLevel> {
  const levels = createDefaultActivityLevels();
  const parts = raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  for (const part of parts) {
    const [id, valueRaw] = part.split(":");
    if (!id) {
      continue;
    }
    const parsed = Number.parseInt(valueRaw ?? "", 10);
    if (!Number.isFinite(parsed)) {
      continue;
    }
    levels[id] = toInterestLevel(parsed);
  }

  return levels;
}