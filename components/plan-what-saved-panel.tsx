import { View, Text, TextInput, type ImageSourcePropType } from "react-native";
import { Image } from "expo-image";

import { PlanDestinationCard } from "@/components/plan-destination-card";
import {
  SAVED_PLACES,
  filterSavedPlaces,
} from "@/constants/plan-saved-places";

const ICON_BOOKMARK =
  require("../assets/images/plan/what/bookmark.svg") as ImageSourcePropType;
const ICON_SEARCH =
  require("../assets/images/plan/search.svg") as ImageSourcePropType;

interface PlanWhatSavedPanelProps {
  query: string;
  onQueryChange: (query: string) => void;
}

/**
 * In-place Saved view on Plan What — search + mock saved places.
 * Replaces the activity accordion when the Saved pill is active.
 */
export function PlanWhatSavedPanel({
  query,
  onQueryChange,
}: PlanWhatSavedPanelProps) {
  const places = filterSavedPlaces(SAVED_PLACES, query);

  return (
    <View className="w-full gap-4">
      <View className="relative w-full">
        <TextInput
          value={query}
          onChangeText={onQueryChange}
          placeholder="Search"
          placeholderTextColor="rgba(117,122,96,0.5)"
          className="h-16 w-full rounded-pill bg-white pl-14 pr-6 text-base font-poppins text-[#444932]"
          style={{
            shadowColor: "#44655A",
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.06,
            shadowRadius: 30,
            elevation: 2,
          }}
        />
        <View className="absolute bottom-0 left-5 top-0 justify-center">
          <Image
            source={ICON_SEARCH}
            style={{ width: 18, height: 18 }}
            contentFit="contain"
          />
        </View>
      </View>

      <View className="w-full gap-6 pt-2">
        <View className="flex-row items-center gap-2">
          <Image
            source={ICON_BOOKMARK}
            style={{ width: 15, height: 20 }}
            contentFit="contain"
          />
          <Text className="text-sm font-poppins-semibold uppercase tracking-[1.4px] leading-5 text-[#444932]">
            SAVED
          </Text>
        </View>

        <View className="w-full gap-4">
          {places.map((place) => (
            <PlanDestinationCard
              key={place.id}
              destination={place}
              selected={false}
              onPress={() => {
                // Stub — must-include / place detail later
              }}
            />
          ))}
          {places.length === 0 ? (
            <Text className="py-8 text-center text-base font-poppins text-subtitle">
              No saved places match
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}
