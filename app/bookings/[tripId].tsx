import { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  type ImageSourcePropType,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BookingEmptyState } from "@/components/booking-empty-state";
import { BookingFlightCard } from "@/components/booking-flight-card";
import { BookingSectionHeader } from "@/components/booking-section-header";
import { BookingStaysSearchCard } from "@/components/booking-stays-search-card";
import { resolveTripBookings } from "@/constants/bookings";
import { getTripById } from "@/constants/trips";
import { formatTripDateRange } from "@/lib/calendar";
import { getTripWithGeo } from "@/lib/trips-api";
import type { Trip } from "@/types/trip";

const ICON_BACK = require("../../assets/images/bookings/back.svg") as ImageSourcePropType;
const ICON_MAP_PIN = require("../../assets/images/bookings/map-pin.svg") as ImageSourcePropType;
const ICON_CALENDAR = require("../../assets/images/bookings/calendar-sm.svg") as ImageSourcePropType;
const ICON_BED = require("../../assets/images/bookings/bed.svg") as ImageSourcePropType;
const ICON_CAR = require("../../assets/images/bookings/car.svg") as ImageSourcePropType;
const ICON_PLANE = require("../../assets/images/bookings/plane-path.svg") as ImageSourcePropType;

function CircleIconButton({
  icon,
  iconWidth,
  iconHeight,
  onPress,
}: {
  icon: ImageSourcePropType;
  iconWidth: number;
  iconHeight: number;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="h-12 w-12 items-center justify-center rounded-full border border-[#c5c9ac] bg-white/90"
      style={{
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 1,
      }}
    >
      <Image
        source={icon}
        style={{ width: iconWidth, height: iconHeight }}
        contentFit="contain"
      />
    </Pressable>
  );
}

export default function TripBookingsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const id = typeof tripId === "string" ? tripId : "";

  const [trip, setTrip] = useState<Trip | undefined>(() =>
    id ? getTripById(id) : undefined
  );
  const [isLoading, setIsLoading] = useState(() =>
    id ? !getTripById(id) : false
  );
  const [loadError, setLoadError] = useState<string | null>(null);
  const [staysSearchExpanded, setStaysSearchExpanded] = useState(false);

  useEffect(() => {
    if (!id) {
      setTrip(undefined);
      setIsLoading(false);
      return;
    }

    const local = getTripById(id);
    if (local) {
      setTrip(local);
      setIsLoading(false);
      setLoadError(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setLoadError(null);

    void getTripWithGeo(id)
      .then((payload) => {
        if (cancelled) {
          return;
        }
        if (!payload) {
          setTrip(undefined);
          setLoadError("Trip not found");
          return;
        }
        setTrip(payload.trip);
      })
      .catch((error: unknown) => {
        if (cancelled) {
          return;
        }
        setTrip(undefined);
        setLoadError(
          error instanceof Error ? error.message : "Could not load trip"
        );
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (isLoading) {
    return (
      <View
        className="flex-1 items-center justify-center bg-background"
        style={{ paddingTop: insets.top }}
      >
        <ActivityIndicator color="#44655A" />
        <Text className="mt-3 text-base font-poppins text-subtitle">
          Loading bookings…
        </Text>
      </View>
    );
  }

  if (!trip) {
    return (
      <View
        className="flex-1 items-center justify-center bg-background px-8"
        style={{ paddingTop: insets.top }}
      >
        <Text className="mb-4 text-center text-base font-poppins text-[#8b2e2e]">
          {loadError ?? "Trip not found"}
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="rounded-pill bg-olive px-5 py-3"
        >
          <Text className="text-sm font-poppins-semibold text-white">Back</Text>
        </Pressable>
      </View>
    );
  }

  const bookings = resolveTripBookings(trip.id, trip.image);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between px-[11px] pb-4 pt-[7px]">
        <CircleIconButton
          icon={ICON_BACK}
          iconWidth={16}
          iconHeight={16}
          onPress={() => router.back()}
        />
        <CircleIconButton
          icon={ICON_MAP_PIN}
          iconWidth={16}
          iconHeight={20}
          onPress={() => router.back()}
        />
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 48,
          gap: 48,
          paddingTop: 8,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full gap-1">
          <Text className="text-[28px] font-poppins-bold text-[#181c1d] tracking-tight leading-[34px]">
            {trip.title}
          </Text>
          <View className="flex-row items-center gap-2">
            <Image
              source={ICON_CALENDAR}
              style={{ width: 14, height: 15 }}
              contentFit="contain"
            />
            <Text className="text-sm font-poppins-semibold text-[#444932] tracking-[0.7px] leading-5">
              {formatTripDateRange(trip.startDate, trip.endDate)}
            </Text>
          </View>
        </View>

        <View
          className="h-48 w-full overflow-hidden rounded-[32px]"
          style={{
            shadowColor: "#000",
            shadowOffset: { width: 0, height: 10 },
            shadowOpacity: 0.1,
            shadowRadius: 15,
            elevation: 4,
          }}
        >
          <Image
            source={bookings.heroImage}
            style={{ width: "100%", height: "100%" }}
            contentFit="cover"
          />
          <LinearGradient
            colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.4)"]}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
            }}
          />
        </View>

        <View className="w-full gap-6">
          <Text className="text-2xl font-poppins-bold text-forest tracking-tight leading-[30px]">
            Bookings
          </Text>

          <View className="w-full gap-4">
            <BookingSectionHeader title="Flights" />
            {bookings.flights.length > 0 ? (
              bookings.flights.map((flight) => (
                <BookingFlightCard key={flight.id} flight={flight} />
              ))
            ) : (
              <BookingEmptyState
                icon={ICON_PLANE}
                iconWidth={48}
                iconHeight={20}
                message="No flights yet"
                ctaLabel="Find a flight"
              />
            )}
          </View>

          <View className="w-full gap-4 pt-6">
            <BookingSectionHeader
              title="Stays"
              expanded={staysSearchExpanded}
              onAddPress={() =>
                setStaysSearchExpanded((prev) => !prev)
              }
            />
            {staysSearchExpanded ? (
              <BookingStaysSearchCard />
            ) : (
              <BookingEmptyState
                icon={ICON_BED}
                iconWidth={37}
                iconHeight={33}
                message="No stays yet"
                ctaLabel={bookings.staysCta}
                onCtaPress={() => setStaysSearchExpanded(true)}
              />
            )}
          </View>

          <View className="w-full gap-4 pt-6">
            <BookingSectionHeader title="Cars" />
            <BookingEmptyState
              icon={ICON_CAR}
              iconWidth={37}
              iconHeight={33}
              message="No car rentals yet"
              ctaLabel="Find a car rental"
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
