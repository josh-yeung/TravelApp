import { useEffect, useState } from "react";
import { Stack } from "expo-router";

import {
  getPlanSessionVersion,
  subscribePlanSession,
} from "@/lib/plan-session";

export const unstable_settings = {
  initialRouteName: "index",
};

export default function PlanStackLayout() {
  const [sessionVersion, setSessionVersion] = useState(getPlanSessionVersion);

  useEffect(() => {
    return subscribePlanSession(() => {
      setSessionVersion(getPlanSessionVersion());
    });
  }, []);

  return (
    <Stack key={sessionVersion} screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="when" />
      <Stack.Screen name="what" />
      <Stack.Screen name="what-saved" />
      <Stack.Screen name="how" />
    </Stack>
  );
}
