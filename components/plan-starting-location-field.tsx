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
import * as Location from "expo-location";

import {
  GeocodePlaceError,
  reverseStartingPlace,
  searchStartingPlaces,
} from "@/lib/geocode-place";
import type { PlaceSuggestion } from "@/types/place";

const ICON_GPS =
  require("../assets/images/plan/how/gps.svg") as ImageSourcePropType;
const ICON_HOUSE =
  require("../assets/images/plan/how/house.svg") as ImageSourcePropType;

const SEARCH_DEBOUNCE_MS = 300;
const MIN_QUERY_LENGTH = 2;

export interface PlanStartingLocationFieldProps {
  /** Confirmed display label, or empty when nothing selected. */
  value: string;
  /** True when value came from a Geoapify pick or GPS reverse. */
  confirmed: boolean;
  disabled?: boolean;
  onChangeText: (text: string) => void;
  onSelectPlace: (place: PlaceSuggestion) => void;
  onClearConfirmation: () => void;
}

/**
 * Starting location: debounced Geoapify autocomplete + GPS reverse geocode.
 * Confirmation = user picked a suggestion or used current location.
 */
export function PlanStartingLocationField({
  value,
  confirmed,
  disabled = false,
  onChangeText,
  onSelectPlace,
  onClearConfirmation,
}: PlanStartingLocationFieldProps) {
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const query = value.trim();
    if (confirmed || query.length < MIN_QUERY_LENGTH || disabled) {
      setSuggestions([]);
      setIsSearching(false);
      return;
    }

    const requestId = ++requestIdRef.current;
    setIsSearching(true);
    setFieldError(null);

    const timer = setTimeout(() => {
      void (async () => {
        try {
          const results = await searchStartingPlaces(query);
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
                : "Could not search locations";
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
  }, [value, confirmed, disabled]);

  function handleChangeText(text: string): void {
    setFieldError(null);
    if (confirmed) {
      onClearConfirmation();
    }
    onChangeText(text);
    setListOpen(true);
  }

  function handleSelect(place: PlaceSuggestion): void {
    setFieldError(null);
    setSuggestions([]);
    setListOpen(false);
    onSelectPlace(place);
  }

  async function handleUseCurrentLocation(): Promise<void> {
    if (disabled || isLocating) {
      return;
    }

    setFieldError(null);
    setIsLocating(true);
    setListOpen(false);
    setSuggestions([]);

    try {
      const existing = await Location.getForegroundPermissionsAsync();
      let status = existing.status;
      if (status !== Location.PermissionStatus.GRANTED) {
        const requested = await Location.requestForegroundPermissionsAsync();
        status = requested.status;
      }

      if (status !== Location.PermissionStatus.GRANTED) {
        setFieldError(
          "Location permission is off. Enable it in Settings, or type a city."
        );
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const place = await reverseStartingPlace(
        position.coords.latitude,
        position.coords.longitude
      );
      onSelectPlace(place);
    } catch (error) {
      const message =
        error instanceof GeocodePlaceError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Could not get current location";
      setFieldError(message);
    } finally {
      setIsLocating(false);
    }
  }

  const showSuggestions =
    listOpen && !confirmed && !disabled && suggestions.length > 0;

  return (
    <View className="w-full gap-2 pt-4">
      <View className="w-full flex-row items-center justify-between">
        <Text className="text-xs font-poppins-bold uppercase tracking-[0.6px] text-[#44655a] leading-4">
          Starting Location
        </Text>
        <Pressable
          className="flex-row items-center gap-1"
          disabled={disabled || isLocating}
          onPress={() => {
            void handleUseCurrentLocation();
          }}
          style={{ opacity: disabled || isLocating ? 0.6 : 1 }}
        >
          {isLocating ? (
            <ActivityIndicator size="small" color="#44655a" />
          ) : (
            <Image
              source={ICON_GPS}
              style={{ width: 14.6, height: 14.6 }}
              contentFit="contain"
            />
          )}
          <Text className="text-xs font-poppins-semibold text-[#44655a] leading-4">
            {isLocating ? "Locating…" : "Use Current Location"}
          </Text>
        </Pressable>
      </View>

      <View className="w-full">
        <View
          className="w-full flex-row items-center gap-3 rounded-pill bg-white p-[14px]"
          style={{
            shadowColor: "#44655A",
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.04,
            shadowRadius: 10,
            elevation: 2,
            zIndex: 2,
          }}
        >
          <View className="h-10 w-10 items-center justify-center rounded-full bg-[rgba(196,232,217,0.4)]">
            <Image
              source={ICON_HOUSE}
              style={{ width: 18.75, height: 19.5 }}
              contentFit="contain"
            />
          </View>
          <TextInput
            value={value}
            onChangeText={handleChangeText}
            onFocus={() => {
              if (!confirmed && suggestions.length > 0) {
                setListOpen(true);
              }
            }}
            className="min-w-0 flex-1 text-sm font-poppins text-[#181c1d] leading-5"
            placeholder="City, Country"
            placeholderTextColor="#444932"
            editable={!disabled}
            autoCorrect={false}
            autoCapitalize="words"
          />
          {isSearching ? (
            <ActivityIndicator size="small" color="#44655a" />
          ) : null}
        </View>

        {showSuggestions ? (
          <View
            className="mt-1 overflow-hidden rounded-2xl bg-white"
            style={{
              shadowColor: "#44655A",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.08,
              shadowRadius: 12,
              elevation: 4,
              zIndex: 3,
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
                  className="text-sm font-poppins text-[#181c1d] leading-5"
                  numberOfLines={2}
                >
                  {place.formatted}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>

      {fieldError ? (
        <Text className="text-xs font-poppins text-[#8b2e2e] leading-4">
          {fieldError}
        </Text>
      ) : null}

      {!confirmed && value.trim().length >= MIN_QUERY_LENGTH && !isSearching ? (
        <Text className="text-xs font-poppins text-[#444932] leading-4">
          Pick a suggestion to confirm this location.
        </Text>
      ) : null}
    </View>
  );
}
