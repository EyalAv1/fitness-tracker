/** Today's date as YYYY-MM-DD in the user's local time zone (not UTC). */
export function todayLocal(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

/** Shift a YYYY-MM-DD date by a number of days. */
export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Day of week (0 = Sunday) for a YYYY-MM-DD date. */
export function weekdayOf(isoDate: string): number {
  return new Date(`${isoDate}T12:00:00Z`).getUTCDay();
}

export const MEAL_SLOTS = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

/** Which meal a time of day belongs to. */
export function slotForHour(hour: number): MealSlot {
  if (hour >= 5 && hour < 11) return "BREAKFAST";
  if (hour >= 11 && hour < 16) return "LUNCH";
  if (hour >= 18 && hour < 22) return "DINNER";
  return "SNACK";
}

export function currentSlot(): MealSlot {
  return slotForHour(new Date().getHours());
}

/** Entries saved before meal slots existed fall back to their log time. */
export function slotOfEntry(entry: {
  mealSlot?: string | null;
  createdAt?: string;
}): MealSlot {
  if (entry.mealSlot && (MEAL_SLOTS as readonly string[]).includes(entry.mealSlot)) {
    return entry.mealSlot as MealSlot;
  }
  return entry.createdAt
    ? slotForHour(new Date(entry.createdAt).getHours())
    : "SNACK";
}
