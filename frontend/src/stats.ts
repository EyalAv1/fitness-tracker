import { addDays } from "./date";
import { ProgressResponse, RecentFood } from "./types";

type Day = ProgressResponse["days"][number];

/**
 * Consecutive days (ending today) on which `hit` is true. Today only counts
 * once it's hit, so an unfinished day doesn't break the streak.
 */
export function computeStreak(
  days: Day[],
  today: string,
  hit: (day: Day) => boolean = (day) => day.proteinHit,
) {
  const byDate = new Map(days.map((day) => [day.date, day]));
  let cursor = today;
  const todayDay = byDate.get(today);
  if (!todayDay || !hit(todayDay)) cursor = addDays(today, -1);

  let streak = 0;
  for (;;) {
    const day = byDate.get(cursor);
    if (!day || !hit(day)) break;
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/** Longest run of consecutive hit days in the range. */
export function bestStreak(days: Day[], hit: (day: Day) => boolean = (d) => d.proteinHit) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let best = 0;
  let run = 0;
  let previous: string | null = null;
  for (const day of sorted) {
    const consecutive = previous !== null && addDays(previous, 1) === day.date;
    if (hit(day)) {
      run = consecutive ? run + 1 : 1;
      best = Math.max(best, run);
    } else {
      run = 0;
    }
    previous = day.date;
  }
  return best;
}

export type Suggestion = {
  food: RecentFood;
  grams: number;
  calories: number;
  protein: number;
};

/**
 * Ranks foods the user already eats by how well their usual portion fills the
 * remaining protein without blowing the calorie budget.
 */
export function suggestNextFoods(
  foods: RecentFood[],
  caloriesLeft: number,
  proteinLeft: number,
  count = 3,
): Suggestion[] {
  if (proteinLeft <= 0) return [];
  const seen = new Set<string>();
  const candidates: Array<Suggestion & { score: number }> = [];

  for (const food of foods) {
    if (seen.has(food.key)) continue;
    seen.add(food.key);
    const grams = Math.round(food.lastGrams || 100);
    const calories = Math.round((food.caloriesPer100g * grams) / 100);
    const protein = Math.round((food.proteinPer100g * grams) / 100);
    if (protein < 4) continue;
    if (caloriesLeft > 0 && calories > caloriesLeft * 1.1) continue;
    const density = protein / Math.max(calories, 1);
    const usefulProtein = Math.min(protein, proteinLeft);
    candidates.push({
      food,
      grams,
      calories,
      protein,
      score: density * usefulProtein + Math.log1p(food.count) * 0.02,
    });
  }

  return candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(({ score: _score, ...rest }) => rest);
}
