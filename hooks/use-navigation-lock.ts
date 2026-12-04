import { useCallback, useRef } from "react";
import { useFocusEffect } from "expo-router";

/**
 * One-shot guard for stack navigations.
 * A ref flips synchronously on first call so rapid taps cannot
 * stack multiple `router.push` copies before the next screen mounts.
 * Resets when this screen is focused again (e.g. user presses Back).
 */
export function useNavigationLock(): {
  isLocked: () => boolean;
  runOnce: (action: () => void) => void;
} {
  const lockedRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      lockedRef.current = false;
    }, [])
  );

  const isLocked = useCallback((): boolean => lockedRef.current, []);

  const runOnce = useCallback((action: () => void): void => {
    if (lockedRef.current) {
      return;
    }
    lockedRef.current = true;
    action();
  }, []);

  return { isLocked, runOnce };
}
