import { View, Text, Pressable, type ImageSourcePropType } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

import type { IoniconName } from "@/constants/plan-activity-filters";

const ICON_CHECK =
  require("../assets/images/plan/what/restaurants/check.svg") as ImageSourcePropType;
const ICON_PLUS =
  require("../assets/images/plan/what/restaurants/plus.svg") as ImageSourcePropType;

interface PlanFilterChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /** Restaurant-style SVG (mutually exclusive with ionicon). */
  icon?: ImageSourcePropType;
  iconWidth?: number;
  iconHeight?: number;
  /** Activity sub-filter Ionicon (mutually exclusive with SVG icon). */
  ionicon?: IoniconName;
}

/**
 * Multi-select preference chip — lime border + check when selected, plus when not.
 * Supports either an SVG asset or an Ionicon in the mint/lime circle.
 */
export function PlanFilterChip({
  label,
  selected,
  onPress,
  icon,
  iconWidth = 15,
  iconHeight = 15,
  ionicon,
}: PlanFilterChipProps) {
  return (
    <Pressable
      onPress={onPress}
      className={`w-full flex-row items-center gap-1 rounded-[32px] bg-white py-[17px] pl-[17px] pr-3 ${
        selected
          ? "border border-[#d4ff00]"
          : "border border-[rgba(197,201,172,0.1)]"
      }`}
      style={{
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 1,
        elevation: 1,
      }}
    >
      <View className="min-w-0 flex-1 flex-row items-center gap-2">
        <View
          className={`h-8 w-8 shrink-0 items-center justify-center rounded-full ${
            selected ? "bg-[#d4ff00]" : "bg-[#c4e8d9]"
          }`}
        >
          {ionicon ? (
            <Ionicons name={ionicon} size={16} color="#181c1d" />
          ) : icon ? (
            <Image
              source={icon}
              style={{ width: iconWidth, height: iconHeight }}
              contentFit="contain"
            />
          ) : null}
        </View>
        <Text
          className="min-w-0 flex-1 text-sm font-poppins text-[#181c1d] leading-5"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {label}
        </Text>
      </View>
      <Image
        source={selected ? ICON_CHECK : ICON_PLUS}
        style={{ width: 32, height: 16.67, flexShrink: 0 }}
        contentFit="contain"
      />
    </Pressable>
  );
}
