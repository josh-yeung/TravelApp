import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  type ImageSourcePropType,
} from "react-native";
import { Image } from "expo-image";

import {
  GeocodePlaceError,
  searchExploreCities,
} from "@/lib/geocode-place";
import type { PlaceSuggestion } from "@/types/place";

const ICON_SEARCH =
  require("../assets/images/explore/search.svg") as ImageSourcePropType;

const SEARCH_DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 2;

export interface ExploreDestinationSearchProps {
  value: string;
  onChangeText: (text: string) => void;
  onSelectPlace: (place: PlaceSuggestion) => void;
}

/**
 * Explore home search: debounced Geoapify city autocomplete (type=city via Edge).
 * Local carousel filtering stays in the parent via onChangeText.
 */
export function ExploreDestinationSearch({
  value,
  onChangeText,
  onSelectPlace,
}: ExploreDestinationSearchProps) {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const query = value.trim();
    if (query.length < MIN_QUERY_LENGTH) {
      setSuggestions([]);
      setIsSearching(false);
      setListOpen(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    setIsSearching(true);
    setFieldError(null);

    const timer = setTimeout(() => {
      void (async () => {
        try {
          const results = await searchExploreCities(query);
          if (requestId !== requestIdRef.current) {
            return;
          }
          setSuggestions(results);
          setListOpen(results.length > 0);
        } catch (error) {
          if (requestId !== requestIdRef.current) {
            return;
          }
          setSuggestions([]);
          setListOpen(false);
          const message =
            error instanceof GeocodePlaceError
              ? error.message
              : error instanceof Error
                ? error.message
                : "Could not search destinations";
          setFieldError(message);
        } finally {
          if (requestId === requestIdRef.current) {
            setIsSearching(false);
          }
        }
      })();
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
    };
  }, [value]);

  function handleChangeText(text: string): void {
    setFieldError(null);
    onChangeText(text);
    setListOpen(true);
  }

  function handleSelect(place: PlaceSuggestion): void {
    setFieldError(null);
    setSuggestions([]);
    setListOpen(false);
    onSelectPlace(place);
  }

  const showSuggestions = listOpen && suggestions.length > 0;

  return (
    <View className="w-full gap-2 px-[26px]">
      <View className="relative w-full">
        <TextInput
          value={value}
          onChangeText={handleChangeText}
          onFocus={() => {
            if (suggestions.length > 0) {
              setListOpen(true);
            }
          }}
          placeholder="Search Destination"
          placeholderTextColor="#536600"
          autoCorrect={false}
          autoCapitalize="words"
          className="h-14 w-full rounded-pill bg-white pl-14 pr-12 text-base font-poppins text-[#536600]"
          style={{
            shadowColor: "#44655A",
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.04,
            shadowRadius: 20,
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
        {isSearching ? (
          <View className="absolute bottom-0 right-5 top-0 justify-center">
            <ActivityIndicator size="small" color="#536600" />
          </View>
        ) : null}
      </View>

      {showSuggestions ? (
        <View
          className="w-full overflow-hidden rounded-2xl bg-white"
          style={{
            shadowColor: "#44655A",
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.08,
            shadowRadius: 12,
            elevation: 4,
          }}
        >
          {suggestions.map((place, index) => (
            <Pressable
              key={place.placeId || `${place.formatted}-${index}`}
              className={`px-4 py-3 ${
                index < suggestions.length - 1
                  ? "border-b border-[#e8eeeb]"
                  : ""
              }`}
              onPress={() => handleSelect(place)}
            >
              <Text
                className="text-base font-poppins text-[#181c1d] leading-5"
                numberOfLines={1}
              >
                {place.name}
              </Text>
              {place.formatted !== place.name ? (
                <Text
                  className="text-sm font-poppins text-[#444932]/70 leading-5"
                  numberOfLines={1}
                >
                  {place.formatted}
                </Text>
              ) : null}
            </Pressable>
          ))}
        </View>
      ) : null}

      {fieldError ? (
        <Text className="w-full text-xs font-poppins text-[#8b2e2e] leading-4">
          {fieldError}
        </Text>
      ) : null}
    </View>
  );
}
