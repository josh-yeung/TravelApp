/**
 * Remounts the Plan wizard stack after a successful generate so
 * destinations, dates, and How defaults start fresh on the next visit.
 * React Navigation keeps tab stacks alive; a versioned key forces unmount.
 */

let planSessionVersion = 0;
const listeners = new Set<() => void>();

export function getPlanSessionVersion(): number {
  return planSessionVersion;
}

export function bumpPlanSession(): void {
  planSessionVersion += 1;
  listeners.forEach((listener) => {
    listener();
  });
}

export function subscribePlanSession(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
