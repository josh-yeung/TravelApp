import { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  type ImageSourcePropType,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PlanProgressHeader } from "@/components/plan-progress-header";
import { PlanWhenCalendar } from "@/components/plan-when-calendar";
import { useNavigationLock } from "@/hooks/use-navigation-lock";
import { formatPlanDateRange, monthsFrom, toIsoDate } from "@/lib/calendar";

const ICON_NEXT =
  require("../../../assets/images/plan/next-arrow.svg") as ImageSourcePropType;

export default function PlanWhenScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { runOnce } = useNavigationLock();
  const { destinations } = useLocalSearchParams<{
    destinations?: string;
  }>();
  const todayIso = toIsoDate(new Date());
  const planMonths = useMemo(() => {
    const now = new Date();
    return monthsFrom(now.getFullYear(), now.getMonth(), 24);
  }, []);

  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");

  const rangeComplete = rangeStart.length > 0 && rangeEnd.length > 0;
  /** One selected day is enough for a day trip; end defaults to start. */
  const canContinue = rangeStart.length > 0;
  const effectiveEnd = rangeEnd.length > 0 ? rangeEnd : rangeStart;

  /**
   * Travel-style range pick: first tap = start, second = end.
   * Tapping before start while awaiting end only moves the start.
   * With a complete range: tap inside shrinks end; tap after extends end; else starts over.
   * A lone start can continue as a single-day trip (or retap to clear).
   */
  const handleSelectDate = (isoDate: string) => {
    if (rangeComplete && isoDate > rangeStart && isoDate < rangeEnd) {
      setRangeEnd(isoDate);
      return;
    }

    if (rangeComplete && isoDate > rangeEnd) {
      setRangeEnd(isoDate);
      return;
    }

    if (!rangeStart || rangeComplete) {
      setRangeStart(isoDate);
      setRangeEnd("");
      return;
    }

    if (isoDate === rangeStart) {
      setRangeStart("");
      setRangeEnd("");
      return;
    }

    if (isoDate < rangeStart) {
      setRangeStart(isoDate);
      return;
    }

    setRangeEnd(isoDate);
  };

  return (
    <View className="flex-1 bg-background" style={{ paddingTop: insets.top }}>
      <PlanProgressHeader
        activeStep={1}
        actionVariant="back"
        onActionPress={() => router.back()}
      />

      <View className="relative flex-1">
        <ScrollView
          className="flex-1"
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + (canContinue ? 160 : 100),
            gap: 24,
            paddingTop: 8,
          }}
          showsVerticalScrollIndicator={false}
        >
          <Text className="text-5xl font-poppins-bold text-[#181c1d] tracking-tighter leading-[48px]">
            When?
          </Text>

          <PlanWhenCalendar
            months={planMonths}
            rangeStart={rangeStart}
            rangeEnd={rangeEnd}
            minDate={todayIso}
            onSelectDate={handleSelectDate}
          />
        </ScrollView>

        {canContinue ? (
          <LinearGradient
            colors={[
              "rgba(247,250,251,0)",
              "rgba(247,250,251,0.9)",
              "#f7fafb",
            ]}
            locations={[0, 0.5, 1]}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              paddingHorizontal: 20,
              paddingTop: 20,
              paddingBottom: Math.max(insets.bottom, 12) + 72,
              alignItems: "center",
            }}
            pointerEvents="box-none"
          >
            <Pressable
              className="w-[300px] flex-row items-center justify-center rounded-pill bg-olive py-5"
              style={{
                shadowColor: "#000",
                shadowOffset: { width: 0, height: 10 },
                shadowOpacity: 0.1,
                shadowRadius: 15,
                elevation: 4,
              }}
              onPress={() => {
                runOnce(() => {
                  router.push({
                    pathname: "/plan/what",
                    params: {
                      destinations:
                        typeof destinations === "string" ? destinations : "",
                      startDate: rangeStart,
                      endDate: effectiveEnd,
                    },
                  });
                });
              }}
            >
              <Text className="text-sm font-poppins-semibold text-white tracking-[0.7px] leading-5">
                {formatPlanDateRange(rangeStart, effectiveEnd)}
              </Text>
              <View className="pl-2">
                <Image
                  source={ICON_NEXT}
                  style={{ width: 16, height: 16 }}
                  contentFit="contain"
                />
              </View>
            </Pressable>
          </LinearGradient>
        ) : null}
      </View>
    </View>
  );
}
