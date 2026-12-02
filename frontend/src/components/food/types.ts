export type FoodResult = {
  id: string;
  kind: "ingredient" | "barcodeProduct" | "meal";
  name: string;
  nameHe?: string | null;
  barcode?: string | null;
  brand?: string | null;
  caloriesPer100g?: number;
  proteinPer100g?: number;
  unitName?: string | null;
  gramsPerUnit?: number | null;
  caloriesPerUnit?: number | null;
  proteinPerUnit?: number | null;
  servingName?: string | null;
  servingWeightGrams?: number | null;
  servingSize?: string | null;
  caloriesPerServing?: number | null;
  proteinPerServing?: number | null;
  isCustom?: boolean;
  createdAt?: Date;
  ingredients?: Array<{ ingredientId: string; grams: number }>;
  /** Last amount the user logged (from recent foods) */
  lastGrams?: number;
};

export type MealIngredientLocal = {
  id: string;
  ingredientId: string;
  name: string;
  nameHe?: string | null;
  caloriesPer100g: number;
  proteinPer100g: number;
  grams?: number;
  units?: number;
  unitName?: string | null;
  gramsPerUnit?: number | null;
  measureMode?: "grams" | "units";
};

export const hasUnits = (food: FoodResult) =>
  food.kind === "ingredient" && !!food.unitName && !!food.gramsPerUnit;

/** Serving weight: explicit, else "30 g" in the serving text, else unit weight. */
export function getServingWeight(food?: FoodResult | null) {
  if (!food) return null;
  const explicitWeight = Number(food.servingWeightGrams || 0);
  if (Number.isFinite(explicitWeight) && explicitWeight > 0) return explicitWeight;
  const servingText = String(food.servingSize || "").trim();
  if (servingText) {
    const gramsMatch = servingText.match(/([\d.,]+)\s*g/i);
    if (gramsMatch) {
      const parsed = Number.parseFloat(gramsMatch[1].replace(",", "."));
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  const unitWeight = Number(food.gramsPerUnit || 0);
  if (Number.isFinite(unitWeight) && unitWeight > 0) return unitWeight;
  return null;
}

export function getServingLabel(food: FoodResult | null | undefined, fallback: string) {
  if (!food) return fallback;
  const explicit = String(food.servingName || "").trim();
  if (explicit) return explicit;
  const unit = String(food.unitName || "").trim();
  if (unit) return unit;
  const servingText = String(food.servingSize || "").trim();
  if (!servingText) return fallback;
  const normalized = servingText
    .replace(/^\d+(?:[.,]\d+)?\s*/i, "")
    .replace(/\(.*?\)/g, "")
    .trim();
  return normalized || fallback;
}

export function mealIngredientGrams(ing: MealIngredientLocal) {
  return ing.measureMode === "units" && ing.units !== undefined && ing.gramsPerUnit
    ? ing.units * ing.gramsPerUnit
    : ing.grams || 0;
}
