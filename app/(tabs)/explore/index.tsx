import { useState } from "react";
import { View, ScrollView, Pressable } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { ExploreDestinationSearch } from "@/components/explore-destination-search";
import { ExploreSection } from "@/components/explore-section";
import { slugifyDestinationName } from "@/constants/destinations";
import {
  EXPLORE_SECTIONS,
  type ExploreSectionData,
} from "@/constants/explore-destinations";
import type { PlaceSuggestion } from "@/types/place";

function filterSections(
  sections: ExploreSectionData[],
  query: string
): ExploreSectionData[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return sections;
  }

  return sections
    .map((section) => ({
      ...section,
      destinations: section.destinations.filter(
        (destination) =>
          destination.name.toLowerCase().includes(normalized) ||
          (destination.region?.toLowerCase().includes(normalized) ?? false) ||
          section.title.toLowerCase().includes(normalized)
      ),
    }))
    .filter((section) => section.destinations.length > 0);
}

export default function ExploreScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const sections = filterSections(EXPLORE_SECTIONS, query);

  const handleDestinationPress = (destinationId: string) => {
    router.push({
      pathname: "/explore/city/[id]",
      params: { id: destinationId },
    });
  };

  const handleSelectPlace = (place: PlaceSuggestion) => {
    const id = slugifyDestinationName(place.name);
    const [lng, lat] = place.coordinates;
    setQuery("");
    router.push({
      pathname: "/explore/city/[id]",
      params: {
        id,
        name: place.name,
        lat: String(lat),
        lng: String(lng),
      },
    });
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120, gap: 48, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center justify-between px-[11px] pb-4 pt-[7px]">
          <Pressable
            onPress={() => router.push("/saved")}
            className="h-12 w-12 items-center justify-center rounded-full border border-black/10 bg-white"
          >
            <Ionicons name="bookmark-outline" size={20} color="#181C1D" />
          </Pressable>
          <Pressable
            onPress={() => router.push("/profile")}
            className="h-12 w-12 items-center justify-center rounded-full border border-black/10 bg-white"
          >
            <Ionicons name="person-outline" size={20} color="#181C1D" />
          </Pressable>
        </View>

        <ExploreDestinationSearch
          value={query}
          onChangeText={setQuery}
          onSelectPlace={handleSelectPlace}
        />

        {sections.map((section) => (
          <ExploreSection
            key={section.id}
            section={section}
            onDestinationPress={handleDestinationPress}
          />
        ))}
      </ScrollView>
    </View>
  );
}
