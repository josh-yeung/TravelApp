import { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  Pressable,
  ActivityIndicator,
  type ImageSourcePropType,
} from "react-native";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import { ExploreCategoryChips } from "@/components/explore-category-chips";
import { ExploreExperienceCard } from "@/components/explore-experience-card";
import {
  DEFAULT_EXPLORE_CATEGORIES,
  experienceImageSource,
  getExploreCityById,
  isExploreCategoryId,
  resolveExploreCityName,
  type ExploreCityExperience,
} from "@/constants/explore-city";
import {
  ExploreCityError,
  fetchExploreCity,
} from "@/lib/explore-city";
import type { ExploreCategoryId } from "@/types/explore-city";

const ICON_SEARCH =
  require("../../../../assets/images/explore/search.svg") as ImageSourcePropType;
const ICON_BACK =
  require("../../../../assets/images/bookings/back.svg") as ImageSourcePropType;

function parseCoordParam(value: string | undefined): number | undefined {
  if (typeof value !== "string" || value.trim().length === 0) {
    return undefined;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

export default function ExploreCityScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id, name, lat, lng } = useLocalSearchParams<{
    id: string;
    name?: string;
    lat?: string;
    lng?: string;
  }>();

  const placeName = typeof name === "string" ? name : undefined;
  const cityId = typeof id === "string" ? id : undefined;
  const seedCity =
    cityId != null
      ? getExploreCityById(cityId, { name: placeName })
      : undefined;
  const resolvedName =
    cityId != null
      ? resolveExploreCityName(cityId, placeName) ?? seedCity?.name
      : undefined;

  const initialLat = parseCoordParam(typeof lat === "string" ? lat : undefined);
  const initialLng = parseCoordParam(typeof lng === "string" ? lng : undefined);

  const [query, setQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] =
    useState<ExploreCategoryId>("popular");
  const [displayName, setDisplayName] = useState(resolvedName ?? "");
  const [tagline, setTagline] = useState(
    seedCity?.tagline ??
      (resolvedName ? `Discover highlights in ${resolvedName}.` : "")
  );
  const [experiences, setExperiences] = useState<ExploreCityExperience[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!cityId || !resolvedName) {
      router.back();
    }
  }, [cityId, resolvedName, router]);

  useEffect(() => {
    if (!resolvedName) {
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    void (async () => {
      try {
        const response = await fetchExploreCity({
          name: resolvedName,
          lat: initialLat,
          lng: initialLng,
          category: selectedCategoryId,
        });
        if (cancelled) {
          return;
        }
        setDisplayName(response.city.name);
        setTagline(response.city.tagline);
        setExperiences(
          response.experiences.map((item) => ({
            id: item.id,
            name: item.name,
            ratingLabel: item.ratingLabel,
            category: item.category,
            neighborhood: item.neighborhood,
            image: experienceImageSource(item.imageUrl),
          }))
        );
      } catch (error) {
        if (cancelled) {
          return;
        }
        const fallback = cityId
          ? getExploreCityById(cityId, { name: placeName })
          : undefined;
        if (fallback && fallback.experiences.length > 0) {
          setDisplayName(fallback.name);
          setTagline(fallback.tagline);
          setExperiences(fallback.experiences);
          setLoadError(null);
        } else {
          setExperiences([]);
          const message =
            error instanceof ExploreCityError
              ? error.message
              : error instanceof Error
                ? error.message
                : "Could not load experiences";
          setLoadError(message);
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    resolvedName,
    selectedCategoryId,
    initialLat,
    initialLng,
    cityId,
    placeName,
  ]);

  const selectedCategoryLabel =
    DEFAULT_EXPLORE_CATEGORIES.find(
      (category) => category.id === selectedCategoryId
    )?.label ?? "Popular";

  const filteredExperiences = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return experiences;
    }
    return experiences.filter(
      (experience) =>
        experience.name.toLowerCase().includes(normalized) ||
        experience.category.toLowerCase().includes(normalized) ||
        experience.neighborhood.toLowerCase().includes(normalized)
    );
  }, [experiences, query]);

  if (!cityId || !resolvedName) {
    return null;
  }

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 128, gap: 24, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center justify-between px-[11px] pb-4 pt-[7px]">
          <Pressable
            onPress={() => router.back()}
            className="h-12 w-12 items-center justify-center rounded-full border border-black/10 bg-white/75"
          >
            <Image
              source={ICON_BACK}
              style={{ width: 16, height: 16 }}
              contentFit="contain"
            />
          </Pressable>
          <Pressable
            onPress={() => router.push("/profile")}
            className="h-12 w-12 items-center justify-center rounded-full border border-black/10 bg-white/75"
          >
            <Ionicons name="person-outline" size={20} color="#181C1D" />
          </Pressable>
        </View>

        <View className="w-full gap-6 px-5">
          <View className="w-full gap-1">
            <Text
              className="text-[28px] font-poppins-bold text-[#181c1d] tracking-tight leading-[34px]"
              style={{ includeFontPadding: false }}
            >
              {displayName || resolvedName}
            </Text>
            <Text
              className="text-base font-poppins text-[#444932] leading-6"
              style={{ includeFontPadding: false }}
            >
              {tagline}
            </Text>
          </View>

          <View className="relative w-full">
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search experiences"
              placeholderTextColor="#536600"
              className="h-14 w-full rounded-pill bg-[#f1f4f5] pl-12 pr-4 text-base font-poppins text-[#536600]"
            />
            <View className="absolute bottom-0 left-4 top-0 justify-center">
              <Image
                source={ICON_SEARCH}
                style={{ width: 18, height: 18 }}
                contentFit="contain"
              />
            </View>
          </View>

          <View className="w-full gap-2">
            <View className="w-full flex-row items-center justify-between">
              <Text
                className="text-[22px] font-poppins-bold text-[#181c1d] tracking-tight leading-7"
                style={{ includeFontPadding: false }}
              >
                Categories
              </Text>
              <Pressable hitSlop={8}>
                <Text
                  className="text-base font-poppins text-olive leading-6"
                  style={{ includeFontPadding: false }}
                >
                  View all
                </Text>
              </Pressable>
            </View>

            <ExploreCategoryChips
              categories={DEFAULT_EXPLORE_CATEGORIES}
              selectedId={selectedCategoryId}
              onSelect={(categoryId) => {
                if (isExploreCategoryId(categoryId)) {
                  setSelectedCategoryId(categoryId);
                }
              }}
            />
          </View>

          <View className="w-full gap-2">
            <Text
              className="text-[22px] font-poppins-bold text-[#181c1d] tracking-tight leading-7"
              style={{ includeFontPadding: false }}
            >
              {selectedCategoryLabel}
            </Text>

            {isLoading ? (
              <View className="items-center py-10">
                <ActivityIndicator size="large" color="#44655A" />
                <Text
                  className="mt-3 text-base font-poppins text-[#444932]/70 leading-6"
                  style={{ includeFontPadding: false }}
                >
                  Loading experiences…
                </Text>
              </View>
            ) : loadError ? (
              <Text
                className="text-base font-poppins text-[#8b2e2e] leading-6"
                style={{ includeFontPadding: false }}
              >
                {loadError}
              </Text>
            ) : filteredExperiences.length > 0 ? (
              <View className="w-full gap-4">
                {filteredExperiences.map((experience) => (
                  <ExploreExperienceCard
                    key={experience.id}
                    experience={experience}
                  />
                ))}
              </View>
            ) : (
              <Text
                className="text-base font-poppins text-[#444932]/70 leading-6"
                style={{ includeFontPadding: false }}
              >
                {experiences.length === 0
                  ? `No ${selectedCategoryLabel.toLowerCase()} found near ${displayName || resolvedName}.`
                  : `No ${selectedCategoryLabel.toLowerCase()} matches right now.`}
              </Text>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
