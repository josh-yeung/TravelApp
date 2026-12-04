import { View, Text, Pressable } from "react-native";

import {
  ACTIVITY_INTEREST_OPTIONS,
  type ActivityInterestLevel,
} from "@/constants/plan-activities";

interface PlanActivityInterestLevelProps {
  value: ActivityInterestLevel;
  onChange: (level: ActivityInterestLevel) => void;
}

/**
 * Segmented interest picker for a What? activity (None → High).
 * Single-select chips keep the accordion lightweight before Phase B constraints.
 */
export function PlanActivityInterestLevel({
  value,
  onChange,
}: PlanActivityInterestLevelProps) {
  return (
    <View className="w-full gap-3 pt-2">
      <Text className="text-xs font-poppins-bold uppercase tracking-[0.6px] text-[#44655a] leading-4">
        Interest
      </Text>
      <View className="w-full flex-row gap-2">
        {ACTIVITY_INTEREST_OPTIONS.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              onPress={() => onChange(option.value)}
              className={`min-h-11 flex-1 items-center justify-center rounded-pill px-2 py-3 ${
                selected ? "bg-olive" : "bg-white"
              }`}
              style={
                selected
                  ? undefined
                  : {
                      shadowColor: "#44655A",
                      shadowOffset: { width: 0, height: 6 },
                      shadowOpacity: 0.04,
                      shadowRadius: 12,
                      elevation: 1,
                    }
              }
            >
              <Text
                className={`text-xs font-poppins-semibold leading-4 ${
                  selected ? "text-white" : "text-[#181c1d]"
                }`}
              >
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
