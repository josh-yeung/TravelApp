import { useCallback, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { TripCard } from "@/components/trip-card";
import { useNavigationLock } from "@/hooks/use-navigation-lock";
import { deleteTrip, listMyTrips } from "@/lib/trips-api";
import type { Trip } from "@/types/trip";

type TripTab = "planned" | "past";

export default function MyTripsScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { runOnce } = useNavigationLock();
  const [activeTab, setActiveTab] = useState<TripTab>("planned");
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menuTripId, setMenuTripId] = useState<string | null>(null);
  const [deletingTripId, setDeletingTripId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadTrips = useCallback(async (mode: "initial" | "refresh") => {
    if (mode === "initial") {
      setIsLoading(true);
    } else {
      setIsRefreshing(true);
    }
    setError(null);
    try {
      const next = await listMyTrips();
      setTrips(next);
    } catch (loadError) {
      const message =
        loadError instanceof Error
          ? loadError.message
          : "Could not load trips";
      setError(message);
      console.error("[MyTrips] load failed", loadError);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadTrips("initial");
    }, [loadTrips])
  );

  const visibleTrips = activeTab === "planned" ? trips : [];

  const handleToggleMenu = useCallback((tripId: string) => {
    setDeleteError(null);
    setMenuTripId((prev) => (prev === tripId ? null : tripId));
  }, []);

  const handleDeleteTrip = useCallback(async (trip: Trip) => {
    setDeleteError(null);
    setDeletingTripId(trip.id);
    try {
      await deleteTrip(trip.id);
      setTrips((prev) => prev.filter((item) => item.id !== trip.id));
      setMenuTripId(null);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not delete trip";
      console.error("[MyTrips] delete failed", err);
      setDeleteError(message);
    } finally {
      setDeletingTripId(null);
    }
  }, []);

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              void loadTrips("refresh");
            }}
          />
        }
      >
        <View className="flex-row items-center justify-between px-5 pt-2 pb-4">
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

        <View className="gap-8 px-5">
          <View className="w-full">
            <Text className="pb-1 text-5xl font-poppins-bold text-heading tracking-tighter leading-[52px]">
              My Trips
            </Text>
            <View className="mt-1 w-full flex-row items-end justify-between">
              <Text className="text-2xl font-poppins-bold text-forest tracking-tight">
                {activeTab === "planned" ? "Planned" : "Past"}
              </Text>
              <Pressable
                onPress={() => {
                  setMenuTripId(null);
                  setDeleteError(null);
                  setActiveTab((prev) =>
                    prev === "planned" ? "past" : "planned"
                  );
                }}
                className="rounded-pill bg-[#E6E9EA] px-3 py-1"
              >
                <Text className="text-base font-poppins text-center text-[#444932]">
                  {activeTab === "planned" ? "Past Trips" : "Planned"}
                </Text>
              </Pressable>
            </View>
          </View>

          <View className="w-full gap-6">
            {deleteError ? (
              <Text className="text-center text-sm font-poppins text-[#8b2e2e]">
                {deleteError}
              </Text>
            ) : null}
            {isLoading ? (
              <View className="items-center py-12">
                <ActivityIndicator color="#44655A" />
                <Text className="mt-3 text-base font-poppins text-subtitle">
                  Loading trips…
                </Text>
              </View>
            ) : error ? (
              <View className="items-center gap-3 py-12">
                <Text className="text-center text-base font-poppins text-[#8b2e2e]">
                  {error}
                </Text>
                <Pressable
                  onPress={() => {
                    void loadTrips("initial");
                  }}
                  className="rounded-pill bg-olive px-4 py-2"
                >
                  <Text className="text-sm font-poppins-semibold text-white">
                    Retry
                  </Text>
                </Pressable>
              </View>
            ) : visibleTrips.length === 0 ? (
              <View className="items-center py-12">
                <Text className="text-base font-poppins text-subtitle">
                  {activeTab === "planned"
                    ? "No planned trips yet — tap Plan to generate one"
                    : "No past trips yet"}
                </Text>
              </View>
            ) : (
              visibleTrips.map((trip) => (
                <TripCard
                  key={trip.id}
                  title={trip.title}
                  dateRange={trip.dateRange}
                  image={trip.image}
                  isMenuOpen={menuTripId === trip.id}
                  isDeleting={deletingTripId === trip.id}
                  onPress={() => {
                    if (menuTripId === trip.id) {
                      setMenuTripId(null);
                      return;
                    }
                    runOnce(() => {
                      router.push({
                        pathname: "/trip/[id]",
                        params: { id: trip.id },
                      });
                    });
                  }}
                  onMenuPress={() => handleToggleMenu(trip.id)}
                  onDeletePress={() => {
                    void handleDeleteTrip(trip);
                  }}
                />
              ))
            )}
          </View>

          <Pressable
            className="w-full flex-row items-center justify-center gap-3 rounded-pill bg-white py-5"
            style={{
              shadowColor: "#000",
              shadowOffset: { width: 0, height: 10 },
              shadowOpacity: 0.1,
              shadowRadius: 8,
              elevation: 4,
            }}
            onPress={() => router.push("/plan")}
          >
            <Ionicons name="add" size={18} color="#44655A" />
            <Text className="text-lg font-poppins-bold text-black">
              Plan Manually
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}
