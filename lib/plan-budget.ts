import type { PlanBudgetTier } from "@/constants/plan-how-options";

/** Day-to-day activity spend rates (excludes flights / lodging). */
export const BUDGET_PER_DAY_USD = {
  backpacker: 100,
  comfort: 200,
  luxury: 400,
} as const;

/** Used when How is missing dates (should be rare). */
export const BUDGET_FALLBACK_DAYS = 7;

export interface PlanBudgetConfig {
  days: number;
  min: number;
  max: number;
  step: number;
  mid: number;
  defaultAmount: number;
  tiers: PlanBudgetTier[];
}

function budgetStepForMax(max: number): number {
  if (max <= 1500) {
    return 50;
  }
  if (max <= 6000) {
    return 100;
  }
  return 250;
}

function roundToStep(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function clampToStep(value: number, min: number, max: number, step: number): number {
  const clamped = Math.min(max, Math.max(min, value));
  return roundToStep(clamped, step);
}

/** Compact dollar label for tier pills, e.g. $700 / $1.4k / $2.8k+. */
export function formatBudgetTierAmount(amount: number, plus = false): string {
  const suffix = plus ? "+" : "";
  if (amount >= 1000) {
    const thousands = amount / 1000;
    const rounded =
      Math.abs(thousands - Math.round(thousands)) < 0.05
        ? String(Math.round(thousands))
        : thousands.toFixed(1).replace(/\.0$/, "");
    return `$${rounded}k${suffix}`;
  }
  return `$${amount.toLocaleString("en-US")}${suffix}`;
}

/**
 * Derive slider range + lifestyle tiers from trip length.
 * Amounts are day-to-day activity totals (not flights/accommodation).
 */
export function buildBudgetConfig(tripDays: number): PlanBudgetConfig {
  const days = Math.max(1, Math.round(tripDays));

  const backpackerRaw = BUDGET_PER_DAY_USD.backpacker * days;
  const comfortRaw = BUDGET_PER_DAY_USD.comfort * days;
  const luxuryRaw = BUDGET_PER_DAY_USD.luxury * days;

  const roughMax = luxuryRaw * 1.25;
  const step = budgetStepForMax(roughMax);

  const min = Math.max(step, roundToStep(backpackerRaw * 0.5, step));
  const max = Math.max(min + step, roundToStep(roughMax, step));

  const backpacker = clampToStep(backpackerRaw, min, max, step);
  const comfort = clampToStep(comfortRaw, min, max, step);
  const luxury = clampToStep(luxuryRaw, min, max, step);
  const mid = clampToStep((min + max) / 2, min, max, step);

  const tiers: PlanBudgetTier[] = [
    {
      id: "backpacker",
      label: `Backpacker\n(${formatBudgetTierAmount(backpacker)})`,
      amount: backpacker,
    },
    {
      id: "comfort",
      label: `Comfort (${formatBudgetTierAmount(comfort)})`,
      amount: comfort,
    },
    {
      id: "luxury",
      label: `Luxury (${formatBudgetTierAmount(luxury, true)})`,
      amount: luxury,
    },
  ];

  return {
    days,
    min,
    max,
    step,
    mid,
    defaultAmount: comfort,
    tiers,
  };
}

export function tierIdForBudgetAmount(
  amount: number,
  tiers: PlanBudgetTier[]
): string | null {
  const match = tiers.find((tier) => tier.amount === amount);
  return match ? match.id : null;
}

export function clampBudgetAmount(
  amount: number,
  config: PlanBudgetConfig
): number {
  return clampToStep(amount, config.min, config.max, config.step);
}
