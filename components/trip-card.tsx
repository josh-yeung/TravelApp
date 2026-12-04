import { View, Text, Pressable, Image, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import type { TripImageSource } from "@/types/trip";

interface TripCardProps {
  title: string;
  dateRange: string;
  image: TripImageSource;
  onPress?: () => void;
  isMenuOpen?: boolean;
  isDeleting?: boolean;
  onMenuPress?: () => void;
  onDeletePress?: () => void;
}

function toImageSource(image: TripImageSource) {
  return typeof image === "string" ? { uri: image } : image;
}

export function TripCard({
  title,
  dateRange,
  image,
  onPress,
  isMenuOpen = false,
  isDeleting = false,
  onMenuPress,
  onDeletePress,
}: TripCardProps) {
  return (
    <Pressable
      onPress={onPress}
      className="w-full flex-row items-center gap-4 rounded-[32px] border border-white/50 bg-white/70 p-[13px]"
      style={{
        shadowColor: "#44655A",
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.04,
        shadowRadius: 20,
        elevation: 2,
      }}
    >
      <Image
        source={toImageSource(image)}
        className="h-24 w-24 rounded-[24px]"
        resizeMode="cover"
      />
      <View className="flex-1 justify-center gap-1">
        <View className="w-full flex-row items-start justify-between gap-2">
          <Text className="flex-1 text-2xl font-poppins-bold text-heading tracking-tight">
            {title}
          </Text>
          <View className="flex-row items-center gap-1.5 pt-0.5">
            {isMenuOpen ? (
              <Pressable
                onPress={(event) => {
                  event.stopPropagation?.();
                  if (!isDeleting) {
                    onDeletePress?.();
                  }
                }}
                hitSlop={8}
                disabled={isDeleting}
                className="h-8 w-8 items-center justify-center rounded-full border border-[#c5c9ac]/60 bg-[#edf8f4]"
                accessibilityRole="button"
                accessibilityLabel={`Delete ${title}`}
              >
                {isDeleting ? (
                  <ActivityIndicator size="small" color="#8b2e2e" />
                ) : (
                  <Ionicons name="trash-outline" size={15} color="#8b2e2e" />
                )}
              </Pressable>
            ) : null}
            <Pressable
              onPress={(event) => {
                event.stopPropagation?.();
                onMenuPress?.();
              }}
              hitSlop={12}
              className="h-8 w-8 items-center justify-center rounded-full"
              accessibilityRole="button"
              accessibilityLabel={
                isMenuOpen ? "Close trip actions" : "Open trip actions"
              }
            >
              <Ionicons
                name={isMenuOpen ? "close" : "ellipsis-vertical"}
                size={16}
                color="#181C1D"
              />
            </Pressable>
          </View>
        </View>
        <View className="flex-row items-center gap-1.5 self-start rounded-pill bg-forest px-2.5 py-1">
          <Ionicons name="calendar" size={12} color="#B0D500" />
          <Text className="text-xs font-poppins-medium text-lime-accent">
            {dateRange}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}
