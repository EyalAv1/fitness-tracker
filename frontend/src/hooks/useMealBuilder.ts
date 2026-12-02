import { useState } from "react";
import { foodsApi, mealsApi } from "../api";
import { useI18n } from "../i18n";
import {
  FoodResult,
  MealIngredientLocal,
  mealIngredientGrams,
} from "../components/food/types";

const emptyNewIngredient = {
  name: "",
  caloriesPer100g: 0,
  proteinPer100g: 0,
  unitName: "",
  gramsPerUnit: 0,
  caloriesPerUnit: 0,
  proteinPerUnit: 0,
  servingName: "",
  servingWeightGrams: 0,
  grams: 100,
};

export type NewIngredientData = typeof emptyNewIngredient;

/** All meal-builder state and actions, shared by the builder card and the food sheet. */
export function useMealBuilder(notify: (message: string) => void, onSaved: () => void) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [mealName, setMealName] = useState("");
  const [ingredients, setIngredients] = useState<MealIngredientLocal[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [searchResults, setSearchResults] = useState<FoodResult[]>([]);
  const [newIngredient, setNewIngredient] = useState(emptyNewIngredient);
  const [busy, setBusy] = useState(false);

  const totals = ingredients.reduce(
    (acc, ing) => {
      const grams = mealIngredientGrams(ing);
      return {
        calories: acc.calories + (ing.caloriesPer100g * grams) / 100,
        protein: acc.protein + (ing.proteinPer100g * grams) / 100,
      };
    },
    { calories: 0, protein: 0 },
  );

  const addFood = (
    food: FoodResult,
    amount?: { grams?: number; units?: number },
  ) => {
    const useUnits = Boolean(food.gramsPerUnit && food.unitName) && amount?.grams === undefined;
    setIngredients((prev) => [
      ...prev,
      {
        id: `local-${Date.now()}-${prev.length}`,
        ingredientId: food.id,
        name: food.name,
        nameHe: food.nameHe,
        caloriesPer100g: food.caloriesPer100g || 0,
        proteinPer100g: food.proteinPer100g || 0,
        unitName: food.unitName,
        gramsPerUnit: food.gramsPerUnit,
        ...(useUnits
          ? { measureMode: "units" as const, units: amount?.units ?? 1 }
          : { measureMode: "grams" as const, grams: amount?.grams ?? 100 }),
      },
    ]);
    setOpen(true);
  };

  const remove = (localId: string) =>
    setIngredients((prev) => prev.filter((ing) => ing.id !== localId));

  const update = (localId: string, changes: Partial<MealIngredientLocal>) =>
    setIngredients((prev) =>
      prev.map((ing) => (ing.id === localId ? { ...ing, ...changes } : ing)),
    );

  const setMeasureMode = (localId: string, mode: "grams" | "units") =>
    setIngredients((prev) =>
      prev.map((ing) => {
        if (ing.id !== localId) return ing;
        if (mode === "units" && ing.gramsPerUnit) {
          return { ...ing, measureMode: "units", units: ing.units || 1, grams: undefined };
        }
        return { ...ing, measureMode: "grams", grams: ing.grams || 100, units: undefined };
      }),
    );

  const searchIngredients = async (query: string) => {
    setSearchInput(query);
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      setSearchResults((await foodsApi.listUnifiedFoods(query, "whole-ingredients")) || []);
    } catch {
      setSearchResults([]);
    }
  };

  const addFromSearch = (food: FoodResult) => {
    addFood(food);
    setSearchInput("");
    setSearchResults([]);
  };

  const createIngredient = async (addToMeal: boolean) => {
    const name = newIngredient.name.trim();
    if (!name) return notify(t("food.error.ingredientName"));
    if (newIngredient.caloriesPer100g < 0 || newIngredient.proteinPer100g < 0) {
      return notify(t("food.error.negative"));
    }
    setBusy(true);
    try {
      const positive = (value: number) => (value > 0 ? Number(value) : undefined);
      const created = await foodsApi.createIngredient({
        name,
        caloriesPer100g: Number(newIngredient.caloriesPer100g),
        proteinPer100g: Number(newIngredient.proteinPer100g),
        unitName: newIngredient.unitName || undefined,
        gramsPerUnit: positive(newIngredient.gramsPerUnit),
        caloriesPerUnit: positive(newIngredient.caloriesPerUnit),
        proteinPerUnit: positive(newIngredient.proteinPerUnit),
        servingName: newIngredient.servingName || undefined,
        servingWeightGrams: positive(newIngredient.servingWeightGrams),
        isCustom: true,
      });
      if (addToMeal) {
        addFood(
          { ...created, kind: "ingredient" },
          created.gramsPerUnit && created.unitName
            ? { units: 1 }
            : { grams: Number(newIngredient.grams) || 100 },
        );
      }
      setNewIngredient(emptyNewIngredient);
      notify(t("food.ingredientCreated"));
      if (searchInput.trim()) await searchIngredients(searchInput);
    } catch (err: any) {
      notify(err.message || t("food.error.generic"));
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setOpen(false);
    setEditingMealId(null);
    setMealName("");
    setIngredients([]);
    setSearchInput("");
    setSearchResults([]);
  };

  const save = async () => {
    if (!mealName.trim()) return notify(t("food.error.mealName"));
    if (ingredients.length === 0) return notify(t("food.error.mealEmpty"));
    setBusy(true);
    try {
      const payload = {
        name: mealName,
        ingredients: ingredients.map((ing) =>
          ing.measureMode === "units" && ing.units !== undefined
            ? { ingredientId: ing.ingredientId, units: ing.units }
            : { ingredientId: ing.ingredientId, grams: ing.grams || 100 },
        ),
      };
      if (editingMealId) await mealsApi.updateMeal(editingMealId, payload);
      else await mealsApi.createMeal(payload);
      notify(editingMealId ? t("food.mealUpdated") : t("food.mealCreated"));
      reset();
      onSaved();
    } catch (err: any) {
      notify(err.message || t("food.error.generic"));
    } finally {
      setBusy(false);
    }
  };

  const startEdit = async (mealId: string) => {
    setBusy(true);
    try {
      const meal = await mealsApi.getMeal(mealId);
      setIngredients(
        (meal?.ingredients || []).map((item: any) => ({
          id: `local-${item.id}`,
          ingredientId: item.ingredient?.id || item.ingredientId,
          name: item.ingredient?.name || "",
          nameHe: item.ingredient?.nameHe,
          caloriesPer100g: item.ingredient?.caloriesPer100g || 0,
          proteinPer100g: item.ingredient?.proteinPer100g || 0,
          grams: Number(item.grams) || 0,
          unitName: item.ingredient?.unitName || null,
          gramsPerUnit: item.ingredient?.gramsPerUnit || null,
          measureMode: "grams" as const,
        })),
      );
      setEditingMealId(mealId);
      setMealName(meal?.name || "");
      setOpen(true);
    } catch (err: any) {
      notify(err.message || t("food.error.generic"));
    } finally {
      setBusy(false);
    }
  };

  return {
    open,
    setOpen,
    editingMealId,
    mealName,
    setMealName,
    ingredients,
    totals: {
      calories: Math.round(totals.calories),
      protein: Math.round(totals.protein),
    },
    searchInput,
    searchResults,
    searchIngredients,
    addFromSearch,
    addFood,
    remove,
    update,
    setMeasureMode,
    newIngredient,
    setNewIngredient,
    createIngredient,
    save,
    reset,
    startEdit,
    busy,
  };
}

export type MealBuilderState = ReturnType<typeof useMealBuilder>;
