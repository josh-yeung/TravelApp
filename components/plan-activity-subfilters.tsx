import { View, Text } from "react-native";

import { PlanFilterChip } from "@/components/plan-filter-chip";
import {
  ACTIVITY_SUBFILTERS,
  ACTIVITY_SUBFILTER_SECTION_LABELS,
} from "@/constants/plan-activity-filters";

interface PlanActivitySubfiltersProps {
  activityId: string;
  selectedIds: string[];
  onToggle: (id: string) => void;
}

/**
 * Stacked multi-select chips for a Plan What activity (shown when interest > 0).
 * Empty selection = any style in that family for Gemini.
 */
export function PlanActivitySubfilters({
  activityId,
  selectedIds,
  onToggle,
}: PlanActivitySubfiltersProps) {
  const options = ACTIVITY_SUBFILTERS[activityId];
  if (!options || options.length === 0) {
    return null;
  }

  const sectionLabel =
    ACTIVITY_SUBFILTER_SECTION_LABELS[activityId] ?? "Styles";

  return (
    <View className="w-full gap-3 pt-2">
      <Text className="text-xs font-poppins-bold uppercase tracking-[0.6px] text-[#44655a] leading-4">
        {sectionLabel}
      </Text>
      <View className="w-full gap-3">
        {options.map((option) => (
          <PlanFilterChip
            key={option.id}
            label={option.label}
            ionicon={option.icon}
            selected={selectedIds.includes(option.id)}
            onPress={() => onToggle(option.id)}
          />
        ))}
      </View>
    </View>
  );
}
