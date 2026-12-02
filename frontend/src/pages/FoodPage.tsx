import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ApiError, logsApi, foodsApi, mealsApi, productsApi } from "../api";
import BarcodeScannerModal from "../components/BarcodeScannerModal";
import { todayLocal } from "../date";
import {
  IconBarcode,
  IconBowl,
  IconCheck,
  IconChevron,
  IconClose,
  IconDumbbell,
  IconEdit,
  IconLeaf,
  IconMoon,
  IconPlus,
  IconSearch,
  IconTrash,
} from "../components/Icons";
import { Sheet, Toast } from "../components/ui";

type FoodResult = {
  id: string;
  kind: "ingredient" | "barcodeProduct" | "meal";
  name: string;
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
};

type MealIngredientLocal = {
  id: string;
  ingredientId: string;
  name: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  grams?: number;
  units?: number;
  unitName?: string | null;
  gramsPerUnit?: number | null;
  measureMode?: "grams" | "units";
};

export default function FoodPage() {
  // Search state
  const [searchInput, setSearchInput] = useState("");
  const [searchTab, setSearchTab] = useState<
    "everything" | "my-meals" | "whole-ingredients"
  >("everything");
  const [searchResults, setSearchResults] = useState<FoodResult[]>([]);
  const [selectedFood, setSelectedFood] = useState<FoodResult | null>(null);
  const [gramsForLog, setGramsForLog] = useState(100);
  const [unitsForLog, setUnitsForLog] = useState(1);
  const [logMeasureMode, setLogMeasureMode] = useState<
    "grams" | "units" | "servings"
  >("grams");
  const location = useLocation();
  const navigate = useNavigate();
  const [isScannerOpen, setIsScannerOpen] = useState(false);

  // Barcode fallback state
  const emptyBarcodeCreator = {
    barcode: "",
    name: "",
    brand: "",
    servingName: "",
    servingWeightGrams: 0,
    servingSize: "",
    caloriesPer100g: 0,
    proteinPer100g: 0,
    caloriesPerServing: 0,
    proteinPerServing: 0,
  };
  const [showBarcodeCreator, setShowBarcodeCreator] = useState(false);
  const [barcodeCreatorData, setBarcodeCreatorData] =
    useState(emptyBarcodeCreator);
  const barcodeCreatorSectionRef = useRef<HTMLElement | null>(null);
  const barcodeCreatorNameInputRef = useRef<HTMLInputElement | null>(null);

  // Meal builder state
  const [buildingMeal, setBuildingMeal] = useState(false);
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [mealName, setMealName] = useState("");
  const [mealIngredients, setMealIngredients] = useState<MealIngredientLocal[]>(
    [],
  );
  const [gramsForMeal, setGramsForMeal] = useState(100);
  const [unitsForMeal, setUnitsForMeal] = useState(1);
  const [mealMeasureMode, setMealMeasureMode] = useState<"grams" | "units">(
    "grams",
  );
  const [ingredientSearchInput, setIngredientSearchInput] = useState("");
  const [ingredientSearchResults, setIngredientSearchResults] = useState<
    FoodResult[]
  >([]);
  const [newIngredientData, setNewIngredientData] = useState({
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
  });
  const [ingredientEditor, setIngredientEditor] = useState<null | {
    id: string;
    name: string;
    caloriesPer100g: number;
    proteinPer100g: number;
    unitName: string;
    gramsPerUnit: number;
    caloriesPerUnit: number;
    proteinPerUnit: number;
    servingName: string;
    servingWeightGrams: number;
  }>(null);

  // Log state
  const [date, setDate] = useState(todayLocal());
  const [entries, setEntries] = useState<any[]>([]);
  const [isWorkoutDay, setIsWorkoutDay] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editingGrams, setEditingGrams] = useState(0);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const clearMessage = useCallback(() => setMessage(""), []);

  const loadDashboard = async () => {
    try {
      const dashboard = await logsApi.getDashboard(date);
      setEntries(dashboard.entries || []);
      setIsWorkoutDay(dashboard.isWorkoutDay);
    } catch (err: any) {
      setMessage("Unable to load dashboard");
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [date]);

  // Serving helpers: explicit serving weight, else "30 g" in the serving
  // text, else the ingredient's unit weight.
  const getServingWeight = useCallback((food?: FoodResult | null) => {
    if (!food) return null;
    const explicitWeight = Number(food.servingWeightGrams || 0);
    if (Number.isFinite(explicitWeight) && explicitWeight > 0) {
      return explicitWeight;
    }
    const servingText = String(food.servingSize || "").trim();
    if (servingText) {
      const gramsMatch = servingText.match(/([\d.,]+)\s*g/i);
      if (gramsMatch) {
        const parsed = Number.parseFloat(gramsMatch[1].replace(",", "."));
        if (Number.isFinite(parsed) && parsed > 0) {
          return parsed;
        }
      }
    }
    const unitWeight = Number(food.gramsPerUnit || 0);
    if (Number.isFinite(unitWeight) && unitWeight > 0) {
      return unitWeight;
    }
    return null;
  }, []);

  const getServingLabel = useCallback((food?: FoodResult | null) => {
    if (!food) return "Serving";
    const explicit = String(food.servingName || "").trim();
    if (explicit) return explicit;
    if (food.unitName) {
      const unit = String(food.unitName).trim();
      if (unit) return unit;
    }
    const servingText = String(food.servingSize || "").trim();
    if (!servingText) return "Serving";
    const normalized = servingText
      .replace(/^\d+(?:[.,]\d+)?\s*/i, "")
      .replace(/\(.*?\)/g, "")
      .trim();
    return normalized || "Serving";
  }, []);

  // /food?scan=1 (from the nav) opens the scanner straight away
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("scan") !== "1") {
      return;
    }
    setMessage("");
    setIsScannerOpen(true);
    navigate(location.pathname, { replace: true });
  }, [location.pathname, location.search, navigate]);

  useEffect(() => {
    if (!showBarcodeCreator) {
      return;
    }
    barcodeCreatorSectionRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
    const focusTimer = window.setTimeout(() => {
      barcodeCreatorNameInputRef.current?.focus();
    }, 180);
    return () => window.clearTimeout(focusTimer);
  }, [showBarcodeCreator]);

  const openQuickBarcodeCreator = useCallback(
    (barcode: string, nextMessage?: string) => {
      setIsScannerOpen(false);
      setSelectedFood(null);
      setSearchResults([]);
      setSearchInput(barcode);
      setShowBarcodeCreator(true);
      setBarcodeCreatorData({ ...emptyBarcodeCreator, barcode });
      setMessage(nextMessage || "Barcode not found. Add it below.");
    },
    [],
  );

  const pickDefaultMeasure = (food: FoodResult) =>
    hasUnits(food) ? "units" : getServingWeight(food) ? "servings" : "grams";

  const handleScannedBarcode = useCallback(
    async (barcode: string) => {
      setLoading(true);
      setMessage("");
      try {
        const product = await productsApi.scanBarcode(barcode);
        setShowBarcodeCreator(false);
        setBarcodeCreatorData(emptyBarcodeCreator);
        setSearchInput(barcode);
        setSearchResults([product]);
        setSelectedFood(product);
        setLogMeasureMode(getServingWeight(product) ? "servings" : "grams");
        setGramsForLog(100);
        setUnitsForLog(1);
        setMessage(`✓ Barcode ${barcode} ready to log`);
        setIsScannerOpen(false);
      } catch (err: any) {
        if (err instanceof ApiError && err.status === 404) {
          openQuickBarcodeCreator(
            barcode,
            "Barcode not found. Add the product below.",
          );
        } else {
          setMessage(err.message || "Unable to fetch barcode product");
        }
      } finally {
        setLoading(false);
      }
    },
    [getServingWeight, openQuickBarcodeCreator],
  );

  // Main search in unified hub
  const handleSearch = async (
    event?: React.FormEvent,
    tabOverride?: "everything" | "my-meals" | "whole-ingredients",
  ) => {
    event?.preventDefault();
    if (!searchInput.trim()) {
      setSearchResults([]);
      return;
    }

    setLoading(true);
    setMessage("");
    setSelectedFood(null);
    try {
      const activeTab = tabOverride || searchTab;
      const results = await foodsApi.listUnifiedFoods(searchInput, activeTab);
      setSearchResults(results || []);

      // Check if it's a barcode lookup and no results
      if (/^\d+$/.test(searchInput) && (!results || results.length === 0)) {
        // Barcode not found - show creator
        openQuickBarcodeCreator(searchInput);
      }
    } catch (err: any) {
      if (/^\d+$/.test(searchInput)) {
        // Barcode lookup failed - show creator
        openQuickBarcodeCreator(searchInput);
      } else {
        setMessage(err.message || "Search failed");
      }
    }
    setLoading(false);
  };

  // Log food directly
  const logNow = async () => {
    if (!selectedFood) return;

    setMessage("");
    setLoading(true);
    try {
      const servingWeight = getServingWeight(selectedFood);
      const gramsFromServings =
        logMeasureMode === "servings" && servingWeight
          ? unitsForLog * servingWeight
          : null;
      const payload =
        selectedFood.kind === "meal"
          ? { mealId: selectedFood.id, date }
          : gramsFromServings !== null
            ? selectedFood.kind === "barcodeProduct"
              ? {
                  barcodeProductId: selectedFood.id,
                  grams: Math.max(0, gramsFromServings),
                  date,
                }
              : {
                  ingredientId: selectedFood.id,
                  grams: Math.max(0, gramsFromServings),
                  date,
                }
          : selectedFood.kind === "barcodeProduct"
            ? { barcodeProductId: selectedFood.id, grams: gramsForLog, date }
            : logMeasureMode === "units" && selectedFood.gramsPerUnit
              ? { ingredientId: selectedFood.id, units: unitsForLog, date }
              : { ingredientId: selectedFood.id, grams: gramsForLog, date };

      await logsApi.addEntry(payload);
      setGramsForLog(100);
      setSelectedFood(null);
      setSearchInput("");
      setSearchResults([]);
      await loadDashboard();
      setMessage("✓ Added to log");
    } catch (err: any) {
      setMessage(err.message || "Unable to add entry");
    }
    setLoading(false);
  };

  // Add to meal being created
  const addToMeal = async () => {
    if (!selectedFood || selectedFood.kind === "meal") return;

    setMessage("");
    try {
      // If it's a barcode product, resolve to ingredient
      let ingredientId = selectedFood.id;
      if (selectedFood.kind === "barcodeProduct") {
        // For barcode products, we need to create an ingredient or use the barcode product directly
        // For now, we'll use the ID directly and let the backend handle it
      }

      // Determine if using units or grams
      const useUnits = selectedFood.gramsPerUnit
        ? mealMeasureMode === "units"
        : false;

      const newMealIng: MealIngredientLocal = {
        id: `local-${Date.now()}`,
        ingredientId,
        name: selectedFood.name,
        caloriesPer100g: selectedFood.caloriesPer100g || 0,
        proteinPer100g: selectedFood.proteinPer100g || 0,
        ...(useUnits
          ? {
              units: unitsForMeal,
              unitName: selectedFood.unitName || undefined,
              gramsPerUnit: selectedFood.gramsPerUnit || undefined,
              measureMode: "units",
            }
          : {
              grams: gramsForMeal,
              measureMode: "grams",
            }),
      };

      setMealIngredients([...mealIngredients, newMealIng]);
      setGramsForMeal(100);
      setUnitsForMeal(1);
      setMealMeasureMode("grams");
      setSelectedFood(null);
      setSearchInput("");
      setSearchResults([]);
    } catch (err: any) {
      setMessage(err.message || "Unable to add to meal");
    }
  };

  // Remove from meal
  const removeFromMeal = (localId: string) => {
    setMealIngredients(mealIngredients.filter((m) => m.id !== localId));
  };

  // Update grams in meal
  const updateMealIngredientGrams = (localId: string, grams: number) => {
    setMealIngredients(
      mealIngredients.map((m) =>
        m.id === localId ? { ...m, grams: Math.max(0, grams) } : m,
      ),
    );
  };

  // Update units in meal
  const updateMealIngredientUnits = (localId: string, units: number) => {
    setMealIngredients(
      mealIngredients.map((m) =>
        m.id === localId ? { ...m, units: Math.max(0, units) } : m,
      ),
    );
  };

  // Update meal ingredient measure mode
  const updateMealIngredientMeasureMode = (
    localId: string,
    mode: "grams" | "units",
  ) => {
    const ingredient = mealIngredients.find((m) => m.id === localId);
    if (!ingredient) return;

    if (mode === "units" && ingredient.gramsPerUnit) {
      // Switch to units: set units to 1, remove grams
      setMealIngredients(
        mealIngredients.map((m) =>
          m.id === localId
            ? {
                ...m,
                measureMode: "units",
                units: m.units || 1,
                grams: undefined,
              }
            : m,
        ),
      );
    } else if (mode === "grams") {
      // Switch to grams: set grams to 100, remove units
      setMealIngredients(
        mealIngredients.map((m) =>
          m.id === localId
            ? {
                ...m,
                measureMode: "grams",
                grams: m.grams || 100,
                units: undefined,
              }
            : m,
        ),
      );
    }
  };

  // Calculate meal macros
  const calculateMealMacros = () => {
    const totalCalories = mealIngredients.reduce((sum, ing) => {
      let grams = ing.grams || 0;
      if (
        ing.measureMode === "units" &&
        ing.units !== undefined &&
        ing.gramsPerUnit
      ) {
        grams = ing.units * ing.gramsPerUnit;
      }
      return sum + (ing.caloriesPer100g * grams) / 100;
    }, 0);
    const totalProtein = mealIngredients.reduce((sum, ing) => {
      let grams = ing.grams || 0;
      if (
        ing.measureMode === "units" &&
        ing.units !== undefined &&
        ing.gramsPerUnit
      ) {
        grams = ing.units * ing.gramsPerUnit;
      }
      return sum + (ing.proteinPer100g * grams) / 100;
    }, 0);
    return {
      totalCalories: Math.round(totalCalories),
      totalProtein: Math.round(totalProtein),
    };
  };

  // Search ingredients for meal builder
  const searchIngredients = async (query: string) => {
    if (!query.trim()) {
      setIngredientSearchResults([]);
      return;
    }

    try {
      const results = await foodsApi.listUnifiedFoods(
        query,
        "whole-ingredients",
      );
      setIngredientSearchResults(results || []);
    } catch (err: any) {
      setIngredientSearchResults([]);
    }
  };

  // Add ingredient from search to meal
  const addIngredientToMeal = (ingredient: FoodResult) => {
    const hasUnits = Boolean(ingredient.gramsPerUnit && ingredient.unitName);
    const newMealIng: MealIngredientLocal = {
      id: `local-${Date.now()}`,
      ingredientId: ingredient.id,
      name: ingredient.name,
      caloriesPer100g: ingredient.caloriesPer100g || 0,
      proteinPer100g: ingredient.proteinPer100g || 0,
      unitName: ingredient.unitName,
      gramsPerUnit: ingredient.gramsPerUnit,
      ...(hasUnits
        ? {
            measureMode: "units" as const,
            units: 1,
          }
        : {
            measureMode: "grams" as const,
            grams: 100,
          }),
    };

    setMealIngredients([...mealIngredients, newMealIng]);
    setIngredientSearchInput("");
    setIngredientSearchResults([]);
  };

  const createIngredient = async (addToCurrentMeal: boolean) => {
    const name = newIngredientData.name.trim();
    if (!name) {
      setMessage("Ingredient name is required");
      return;
    }

    if (
      newIngredientData.caloriesPer100g < 0 ||
      newIngredientData.proteinPer100g < 0
    ) {
      setMessage("Calories and protein must be zero or greater");
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const ingredient = await foodsApi.createIngredient({
        name,
        caloriesPer100g: Number(newIngredientData.caloriesPer100g),
        proteinPer100g: Number(newIngredientData.proteinPer100g),
        unitName: newIngredientData.unitName || undefined,
        gramsPerUnit:
          newIngredientData.gramsPerUnit > 0
            ? Number(newIngredientData.gramsPerUnit)
            : undefined,
        caloriesPerUnit:
          newIngredientData.caloriesPerUnit > 0
            ? Number(newIngredientData.caloriesPerUnit)
            : undefined,
        proteinPerUnit:
          newIngredientData.proteinPerUnit > 0
            ? Number(newIngredientData.proteinPerUnit)
            : undefined,
        servingName: newIngredientData.servingName || undefined,
        servingWeightGrams:
          newIngredientData.servingWeightGrams > 0
            ? Number(newIngredientData.servingWeightGrams)
            : undefined,
        isCustom: true,
      });

      if (addToCurrentMeal) {
        const hasUnits = Boolean(
          ingredient.gramsPerUnit && ingredient.unitName,
        );
        setMealIngredients((prev) => [
          ...prev,
          {
            id: `local-${Date.now()}`,
            ingredientId: ingredient.id,
            name: ingredient.name,
            caloriesPer100g: ingredient.caloriesPer100g || 0,
            proteinPer100g: ingredient.proteinPer100g || 0,
            unitName: ingredient.unitName,
            gramsPerUnit: ingredient.gramsPerUnit,
            ...(hasUnits
              ? {
                  measureMode: "units" as const,
                  units: 1,
                }
              : {
                  measureMode: "grams" as const,
                  grams: Number(newIngredientData.grams) || 100,
                }),
          },
        ]);
      }

      setNewIngredientData({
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
      });

      if (ingredientSearchInput.trim()) {
        await searchIngredients(ingredientSearchInput);
      }
    } catch (err: any) {
      setMessage(err.message || "Unable to create ingredient");
    }
    setLoading(false);
  };

  // Save meal
  const saveMeal = async () => {
    if (!mealName.trim()) {
      setMessage("Meal name is required");
      return;
    }

    if (mealIngredients.length === 0) {
      setMessage("Add at least one ingredient");
      return;
    }

    setMessage("");
    setLoading(true);
    try {
      const payload = {
        name: mealName,
        ingredients: mealIngredients.map((ing) => {
          const ingredient: any = {
            ingredientId: ing.ingredientId,
          };
          if (ing.measureMode === "units" && ing.units !== undefined) {
            ingredient.units = ing.units;
          } else {
            ingredient.grams = ing.grams || 100;
          }
          return ingredient;
        }),
      };

      if (editingMealId) {
        await mealsApi.updateMeal(editingMealId, payload);
      } else {
        await mealsApi.createMeal(payload);
      }
      setMealName("");
      setMealIngredients([]);
      setBuildingMeal(false);
      setEditingMealId(null);
      if (searchInput.trim()) {
        await handleSearch();
      }
      setMessage(editingMealId ? "✓ Meal updated" : "✓ Meal created");
    } catch (err: any) {
      setMessage(err.message || "Unable to save meal");
    }
    setLoading(false);
  };

  const startEditMeal = async (mealId: string) => {
    setLoading(true);
    setMessage("");
    try {
      const meal = await mealsApi.getMeal(mealId);
      const ingredients = Array.isArray(meal?.ingredients)
        ? meal.ingredients.map((item: any) => ({
            id: `local-${item.id}`,
            ingredientId: item.ingredient?.id || item.ingredientId,
            name: item.ingredient?.name || "Ingredient",
            caloriesPer100g: item.ingredient?.caloriesPer100g || 0,
            proteinPer100g: item.ingredient?.proteinPer100g || 0,
            grams: Number(item.grams) || 0,
            unitName: item.ingredient?.unitName || null,
            gramsPerUnit: item.ingredient?.gramsPerUnit || null,
            measureMode: "grams" as const,
          }))
        : [];

      setEditingMealId(mealId);
      setMealName(meal?.name || "");
      setMealIngredients(ingredients);
      setBuildingMeal(true);
      setSelectedFood(null);
      setMessage("Editing meal");
    } catch (err: any) {
      setMessage(err.message || "Unable to load meal for editing");
    }
    setLoading(false);
  };

  const handleDeleteMeal = async (mealId: string) => {
    const confirmed = window.confirm(
      "Delete this meal? This action cannot be undone.",
    );
    if (!confirmed) return;

    setLoading(true);
    setMessage("");
    try {
      await mealsApi.deleteMeal(mealId);
      if (selectedFood?.id === mealId) {
        setSelectedFood(null);
      }
      if (searchInput.trim()) {
        await handleSearch();
      }
      setMessage("✓ Meal deleted");
    } catch (err: any) {
      setMessage(err.message || "Unable to delete meal");
    }
    setLoading(false);
  };

  const startEditIngredient = (food: FoodResult) => {
    if (food.kind !== "ingredient") return;
    setIngredientEditor({
      id: food.id,
      name: food.name,
      caloriesPer100g: Number(food.caloriesPer100g || 0),
      proteinPer100g: Number(food.proteinPer100g || 0),
      unitName: String(food.unitName || ""),
      gramsPerUnit: Number(food.gramsPerUnit || 0),
      caloriesPerUnit: Number(food.caloriesPerUnit || 0),
      proteinPerUnit: Number(food.proteinPerUnit || 0),
      servingName: String(food.servingName || ""),
      servingWeightGrams: Number(food.servingWeightGrams || 0),
    });
  };

  const saveIngredientEdit = async () => {
    if (!ingredientEditor) return;

    const name = ingredientEditor.name.trim();
    if (!name) {
      setMessage("Ingredient name is required");
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const updated = await foodsApi.updateIngredient(ingredientEditor.id, {
        name,
        caloriesPer100g: Number(ingredientEditor.caloriesPer100g),
        proteinPer100g: Number(ingredientEditor.proteinPer100g),
        unitName: ingredientEditor.unitName || undefined,
        gramsPerUnit:
          ingredientEditor.gramsPerUnit > 0
            ? Number(ingredientEditor.gramsPerUnit)
            : undefined,
        caloriesPerUnit:
          ingredientEditor.caloriesPerUnit > 0
            ? Number(ingredientEditor.caloriesPerUnit)
            : undefined,
        proteinPerUnit:
          ingredientEditor.proteinPerUnit > 0
            ? Number(ingredientEditor.proteinPerUnit)
            : undefined,
        servingName: ingredientEditor.servingName || undefined,
        servingWeightGrams:
          ingredientEditor.servingWeightGrams > 0
            ? Number(ingredientEditor.servingWeightGrams)
            : undefined,
      });

      if (selectedFood?.id === ingredientEditor.id) {
        setSelectedFood({
          ...selectedFood,
          name: updated.name,
          caloriesPer100g: updated.caloriesPer100g,
          proteinPer100g: updated.proteinPer100g,
          unitName: updated.unitName,
          gramsPerUnit: updated.gramsPerUnit,
          caloriesPerUnit: updated.caloriesPerUnit,
          proteinPerUnit: updated.proteinPerUnit,
          servingName: updated.servingName,
          servingWeightGrams: updated.servingWeightGrams,
        });
      }

      setIngredientEditor(null);
      if (searchInput.trim()) {
        await handleSearch();
      }
      setMessage("✓ Ingredient updated");
    } catch (err: any) {
      setMessage(err.message || "Unable to update ingredient");
    }
    setLoading(false);
  };

  const handleDeleteIngredient = async (ingredientId: string) => {
    const confirmed = window.confirm("Delete this ingredient?");
    if (!confirmed) return;

    setLoading(true);
    setMessage("");
    try {
      await foodsApi.deleteIngredient(ingredientId);
      if (selectedFood?.id === ingredientId) {
        setSelectedFood(null);
      }
      setIngredientEditor(null);
      if (searchInput.trim()) {
        await handleSearch();
      }
      setMessage("✓ Ingredient deleted");
    } catch (err: any) {
      setMessage(err.message || "Unable to delete ingredient");
    }
    setLoading(false);
  };

  // Create barcode product fallback
  const createBarcodeProduct = async () => {
    if (
      !barcodeCreatorData.barcode ||
      !barcodeCreatorData.name ||
      barcodeCreatorData.caloriesPer100g < 0 ||
      barcodeCreatorData.proteinPer100g < 0 ||
      barcodeCreatorData.caloriesPerServing < 0 ||
      barcodeCreatorData.proteinPerServing < 0
    ) {
      setMessage("Barcode, name and non-negative nutrition values are required");
      return;
    }

    setMessage("");
    setLoading(true);
    try {
      const createdProduct =
        await foodsApi.createBarcodeProduct(barcodeCreatorData);
      setBarcodeCreatorData(emptyBarcodeCreator);
      setShowBarcodeCreator(false);
      setSearchResults([createdProduct]);
      setSelectedFood(createdProduct);
      setLogMeasureMode(
        getServingWeight(createdProduct) ? "servings" : "grams",
      );
      setGramsForLog(100);
      setUnitsForLog(1);
      setMessage("✓ Product added. Log it below.");
    } catch (err: any) {
      setMessage(err.message || "Unable to create barcode product");
    }
    setLoading(false);
  };

  // Toggle workout
  const toggleWorkout = async () => {
    setMessage("");
    try {
      await logsApi.toggleWorkout({ date, isWorkoutDay: !isWorkoutDay });
      await loadDashboard();
    } catch (err: any) {
      setMessage(err.message || "Unable to toggle workout");
    }
  };

  // Edit entry
  const startEditing = (entry: any) => {
    setEditingEntryId(entry.id);
    setEditingGrams(entry.grams);
  };

  const saveEdit = async () => {
    if (!editingEntryId) return;

    setMessage("");
    try {
      await logsApi.updateEntry(editingEntryId, { grams: editingGrams });
      setEditingEntryId(null);
      await loadDashboard();
      setMessage("✓ Entry updated");
    } catch (err: any) {
      setMessage(err.message || "Unable to update entry");
    }
  };

  const deleteEntry = async (entryId: string) => {
    setMessage("");
    try {
      await logsApi.deleteEntry(entryId);
      await loadDashboard();
      setMessage("✓ Entry deleted");
    } catch (err: any) {
      setMessage(err.message || "Unable to delete entry");
    }
  };

  const mealMacros = buildingMeal ? calculateMealMacros() : null;

  const closeSelectedFood = () => {
    setSelectedFood(null);
    setGramsForLog(100);
    setUnitsForLog(1);
    setLogMeasureMode("grams");
    setIngredientEditor(null);
  };

  const addSelectedToMeal = async () => {
    await addToMeal();
    setBuildingMeal(true);
    setMessage("✓ Added to meal");
  };

  const cancelMealBuilder = () => {
    setBuildingMeal(false);
    setEditingMealId(null);
    setMealName("");
    setMealIngredients([]);
    setIngredientSearchInput("");
  };

  const kindIcon = (kind?: string) =>
    kind === "meal" ? (
      <span className="list-icon meal">
        <IconBowl />
      </span>
    ) : kind === "barcodeProduct" ? (
      <span className="list-icon barcode">
        <IconBarcode />
      </span>
    ) : (
      <span className="list-icon ingredient">
        <IconLeaf />
      </span>
    );

  const kindLabel = (kind: FoodResult["kind"]) =>
    kind === "meal" ? "Meal" : kind === "barcodeProduct" ? "Barcode" : "Ingredient";

  const entryMacros = (entry: any) => ({
    calories: Math.round(
      entry.calories ?? entry.product.caloriesPer100g * (entry.grams / 100),
    ),
    protein: Math.round(
      entry.protein ?? entry.product.proteinPer100g * (entry.grams / 100),
    ),
  });

  const dayTotals = entries.reduce(
    (acc, entry) => {
      const m = entryMacros(entry);
      return { calories: acc.calories + m.calories, protein: acc.protein + m.protein };
    },
    { calories: 0, protein: 0 },
  );

  const hasUnits = (food: FoodResult) =>
    food.kind === "ingredient" && !!food.unitName && !!food.gramsPerUnit;

  const editingEntry = entries.find((entry) => entry.id === editingEntryId);

  /** Small helper for the ingredient editor's numeric fields */
  const editorNumber = (
    key:
      | "caloriesPer100g"
      | "proteinPer100g"
      | "gramsPerUnit"
      | "caloriesPerUnit"
      | "proteinPerUnit"
      | "servingWeightGrams",
    label: string,
  ) => (
    <label>
      {label}
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        value={ingredientEditor ? ingredientEditor[key] : 0}
        onChange={(e) =>
          setIngredientEditor((prev) =>
            prev ? { ...prev, [key]: Math.max(0, Number(e.target.value)) } : prev,
          )
        }
      />
    </label>
  );

  const newIngredientNumber = (
    key:
      | "grams"
      | "caloriesPer100g"
      | "proteinPer100g"
      | "gramsPerUnit"
      | "caloriesPerUnit"
      | "proteinPerUnit"
      | "servingWeightGrams",
    label: string,
  ) => (
    <label>
      {label}
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        value={newIngredientData[key]}
        onChange={(e) =>
          setNewIngredientData((prev) => ({
            ...prev,
            [key]: Math.max(0, Number(e.target.value)),
          }))
        }
      />
    </label>
  );

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>Log food</h1>
          <p>Search, scan a barcode, or build a meal you eat often.</p>
        </div>
      </div>

      {/* Day controls */}
      <section className="card">
        <div className="toolbar">
          <label>
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <button
            className="day-toggle"
            type="button"
            aria-pressed={isWorkoutDay}
            onClick={toggleWorkout}
          >
            <span className="knob">
              {isWorkoutDay ? <IconDumbbell /> : <IconMoon />}
            </span>
            {isWorkoutDay ? "Workout day" : "Rest day"}
          </button>
        </div>
      </section>

      {/* Search hub */}
      <section className="card">
        <form onSubmit={handleSearch} className="stack">
          <div className="search-bar">
            <IconSearch className="search-icon" />
            <input
              type="search"
              enterKeyHint="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Food name or barcode number"
              aria-label="Search foods"
            />
            <button className="button" type="submit" disabled={loading}>
              <IconSearch />
              <span className="button-label">
                {loading ? "Searching..." : "Search"}
              </span>
            </button>
          </div>
          <button
            className="button button-secondary button-block scan-button"
            type="button"
            onClick={() => {
              setMessage("");
              setIsScannerOpen(true);
            }}
          >
            <IconBarcode />
            Scan a barcode with your camera
          </button>
          <div className="segmented" role="group" aria-label="Filter results">
            {(["everything", "my-meals", "whole-ingredients"] as const).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={searchTab === tab}
                  onClick={() => {
                    setSearchTab(tab);
                    if (searchInput.trim()) {
                      handleSearch(undefined, tab);
                    }
                  }}
                >
                  {tab === "everything"
                    ? "Everything"
                    : tab === "my-meals"
                      ? "My meals"
                      : "Ingredients"}
                </button>
              ),
            )}
          </div>
        </form>

        {searchResults.length > 0 && (
          <div style={{ marginTop: 18 }}>
            <div className="text-muted" style={{ marginBottom: 10 }}>
              {searchResults.length} result{searchResults.length === 1 ? "" : "s"}
            </div>
            <ul className="list">
              {searchResults.map((food) => (
                <li key={`${food.kind}-${food.id}`}>
                  <button
                    type="button"
                    className="list-row compact-mobile"
                    onClick={() => {
                      setSelectedFood(food);
                      setLogMeasureMode(pickDefaultMeasure(food));
                      setUnitsForLog(1);
                      setMealMeasureMode(hasUnits(food) ? "units" : "grams");
                    }}
                  >
                    {kindIcon(food.kind)}
                    <div className="list-main">
                      <div className="list-title">{food.name}</div>
                      <div className="list-meta">
                        {kindLabel(food.kind)}
                        {food.brand ? ` · ${food.brand}` : ""}
                        {food.barcode ? ` · ${food.barcode}` : ""}
                      </div>
                    </div>
                    {food.kind !== "meal" ? (
                      <div className="list-macros">
                        <span className="macro cal">
                          <strong>{Math.round(food.caloriesPer100g || 0)}</strong>
                          <small>kcal/100g</small>
                        </span>
                        <span className="macro pro">
                          <strong>{Math.round(food.proteinPer100g || 0)}</strong>
                          <small>g/100g</small>
                        </span>
                      </div>
                    ) : (
                      <IconChevron
                        width={20}
                        height={20}
                        style={{ color: "var(--text-faint)" }}
                      />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Barcode not found */}
      {showBarcodeCreator && (
        <section className="card callout" ref={barcodeCreatorSectionRef}>
          <div className="card-header">
            <h3>Add this barcode</h3>
            <span className="pill pill-cal">
              <IconBarcode />
              {barcodeCreatorData.barcode}
            </span>
          </div>
          <p className="text-muted">
            We don't know this product yet. Copy the values from the package
            label and it'll be found next time.
          </p>
          <div className="grid-col-2">
            <label>
              Product name
              <input
                ref={barcodeCreatorNameInputRef}
                type="text"
                value={barcodeCreatorData.name}
                onChange={(e) =>
                  setBarcodeCreatorData({
                    ...barcodeCreatorData,
                    name: e.target.value,
                  })
                }
                required
              />
            </label>
            <label>
              Brand <span className="field-hint">optional</span>
              <input
                type="text"
                value={barcodeCreatorData.brand}
                onChange={(e) =>
                  setBarcodeCreatorData({
                    ...barcodeCreatorData,
                    brand: e.target.value,
                  })
                }
              />
            </label>
            <label>
              Calories per 100 g
              <input
                type="number"
                inputMode="decimal"
                value={barcodeCreatorData.caloriesPer100g}
                onChange={(e) =>
                  setBarcodeCreatorData({
                    ...barcodeCreatorData,
                    caloriesPer100g: Number(e.target.value),
                  })
                }
                required
              />
            </label>
            <label>
              Protein per 100 g
              <input
                type="number"
                inputMode="decimal"
                value={barcodeCreatorData.proteinPer100g}
                onChange={(e) =>
                  setBarcodeCreatorData({
                    ...barcodeCreatorData,
                    proteinPer100g: Number(e.target.value),
                  })
                }
                required
              />
            </label>
            <label>
              Serving name <span className="field-hint">optional</span>
              <input
                type="text"
                value={barcodeCreatorData.servingName}
                onChange={(e) =>
                  setBarcodeCreatorData({
                    ...barcodeCreatorData,
                    servingName: e.target.value,
                  })
                }
                placeholder="e.g. bottle"
              />
            </label>
            <label>
              Serving weight (g) <span className="field-hint">optional</span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={barcodeCreatorData.servingWeightGrams}
                onChange={(e) =>
                  setBarcodeCreatorData({
                    ...barcodeCreatorData,
                    servingWeightGrams: Math.max(0, Number(e.target.value)),
                  })
                }
              />
            </label>
            <label>
              Calories per serving <span className="field-hint">optional</span>
              <input
                type="number"
                inputMode="decimal"
                value={barcodeCreatorData.caloriesPerServing}
                onChange={(e) =>
                  setBarcodeCreatorData({
                    ...barcodeCreatorData,
                    caloriesPerServing: Number(e.target.value),
                  })
                }
              />
            </label>
            <label>
              Protein per serving <span className="field-hint">optional</span>
              <input
                type="number"
                inputMode="decimal"
                value={barcodeCreatorData.proteinPerServing}
                onChange={(e) =>
                  setBarcodeCreatorData({
                    ...barcodeCreatorData,
                    proteinPerServing: Number(e.target.value),
                  })
                }
              />
            </label>
          </div>
          <div className="form-actions" style={{ marginTop: 16 }}>
            <button
              className="button"
              type="button"
              onClick={createBarcodeProduct}
              disabled={loading}
            >
              {loading ? "Adding..." : "Add product"}
            </button>
            <button
              className="button button-ghost"
              type="button"
              onClick={() => {
                setShowBarcodeCreator(false);
                setBarcodeCreatorData(emptyBarcodeCreator);
              }}
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* Meal builder */}
      <section className="card">
        {!buildingMeal ? (
          <div className="toolbar">
            <div>
              <h3 style={{ marginBottom: 4 }}>Build a meal</h3>
              <div className="text-muted">
                Save a combination of ingredients and log it in one tap.
              </div>
            </div>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => setBuildingMeal(true)}
            >
              <IconBowl />
              Build a meal
            </button>
          </div>
        ) : (
          <div className="stack">
            <div className="card-header" style={{ marginBottom: 0 }}>
              <h2>{editingMealId ? "Edit meal" : "New meal"}</h2>
              <button
                className="icon-button"
                type="button"
                aria-label="Close meal builder"
                onClick={cancelMealBuilder}
              >
                <IconClose />
              </button>
            </div>

            {mealMacros && (
              <div className="macro-banner">
                <div>
                  <small>Calories</small>
                  <strong className="text-cal">{mealMacros.totalCalories}</strong>
                </div>
                <div>
                  <small>Protein</small>
                  <strong className="text-pro">{mealMacros.totalProtein} g</strong>
                </div>
              </div>
            )}

            <label>
              Meal name
              <input
                type="text"
                value={mealName}
                onChange={(e) => setMealName(e.target.value)}
                placeholder="e.g. Post-workout shake"
              />
            </label>

            <div>
              <label>
                Add ingredients
                <div className="search-bar">
                  <IconSearch className="search-icon" />
                  <input
                    type="search"
                    value={ingredientSearchInput}
                    onChange={(e) => {
                      setIngredientSearchInput(e.target.value);
                      searchIngredients(e.target.value);
                    }}
                    placeholder="Start typing an ingredient"
                  />
                </div>
              </label>
              {ingredientSearchResults.length > 0 && (
                <div className="suggestions">
                  {ingredientSearchResults.map((ing) => (
                    <button
                      key={ing.id}
                      type="button"
                      onClick={() => addIngredientToMeal(ing)}
                    >
                      <span>{ing.name}</span>
                      <IconPlus
                        width={18}
                        height={18}
                        style={{ color: "var(--pro)" }}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {mealIngredients.length > 0 ? (
              <ul className="list">
                {mealIngredients.map((ing) => {
                  const displayGrams =
                    ing.measureMode === "units" &&
                    ing.units !== undefined &&
                    ing.gramsPerUnit
                      ? ing.units * ing.gramsPerUnit
                      : ing.grams || 0;
                  return (
                    <li key={ing.id} className="list-row meal-ingredient-row">
                      <div className="list-main">
                        <div className="list-title">{ing.name}</div>
                        <div className="list-meta">
                          <span className="text-cal">
                            {Math.round((ing.caloriesPer100g * displayGrams) / 100)} kcal
                          </span>
                          {" · "}
                          <span className="text-pro">
                            {Math.round((ing.proteinPer100g * displayGrams) / 100)} g protein
                          </span>
                        </div>
                      </div>
                      <div className="amount-input">
                        {ing.gramsPerUnit && ing.measureMode === "units" ? (
                          <input
                            type="number"
                            inputMode="decimal"
                            aria-label={`${ing.name} units`}
                            value={ing.units || 1}
                            onChange={(e) =>
                              updateMealIngredientUnits(
                                ing.id,
                                Number(e.target.value),
                              )
                            }
                            min="0"
                            step="0.01"
                          />
                        ) : (
                          <input
                            type="number"
                            inputMode="decimal"
                            aria-label={`${ing.name} grams`}
                            value={ing.grams || 0}
                            onChange={(e) =>
                              updateMealIngredientGrams(
                                ing.id,
                                Number(e.target.value),
                              )
                            }
                            min="0"
                          />
                        )}
                        {ing.gramsPerUnit ? (
                          <select
                            aria-label="Measure"
                            value={ing.measureMode || "grams"}
                            onChange={(e) =>
                              updateMealIngredientMeasureMode(
                                ing.id,
                                e.target.value as "grams" | "units",
                              )
                            }
                          >
                            <option value="units">{ing.unitName || "units"}</option>
                            <option value="grams">g</option>
                          </select>
                        ) : (
                          <span className="text-muted">g</span>
                        )}
                      </div>
                      <button
                        className="icon-button danger"
                        type="button"
                        aria-label={`Remove ${ing.name}`}
                        onClick={() => removeFromMeal(ing.id)}
                      >
                        <IconTrash />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="empty-state" style={{ padding: "12px 0" }}>
                <p>No ingredients yet. Search above to add the first one.</p>
              </div>
            )}

            <details className="disclosure card-inset card-dashed">
              <summary>
                <IconChevron />
                Can't find it? Create an ingredient
              </summary>
              <div className="stack" style={{ marginTop: 12 }}>
                <div className="grid-col-2">
                  <label>
                    Ingredient name
                    <input
                      type="text"
                      value={newIngredientData.name}
                      onChange={(e) =>
                        setNewIngredientData((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      placeholder="e.g. Cooked lentils"
                    />
                  </label>
                  {newIngredientNumber("grams", "Grams in this meal")}
                  {newIngredientNumber("caloriesPer100g", "Calories per 100 g")}
                  {newIngredientNumber("proteinPer100g", "Protein per 100 g")}
                  <label>
                    Unit name <span className="field-hint">optional</span>
                    <input
                      type="text"
                      value={newIngredientData.unitName}
                      onChange={(e) =>
                        setNewIngredientData((prev) => ({
                          ...prev,
                          unitName: e.target.value,
                        }))
                      }
                      placeholder="e.g. rice cake"
                    />
                  </label>
                  {newIngredientNumber("gramsPerUnit", "Grams per unit")}
                  {newIngredientNumber("caloriesPerUnit", "Calories per unit")}
                  {newIngredientNumber("proteinPerUnit", "Protein per unit")}
                  <label>
                    Serving name <span className="field-hint">optional</span>
                    <input
                      type="text"
                      value={newIngredientData.servingName}
                      onChange={(e) =>
                        setNewIngredientData((prev) => ({
                          ...prev,
                          servingName: e.target.value,
                        }))
                      }
                      placeholder="e.g. tablespoon"
                    />
                  </label>
                  {newIngredientNumber("servingWeightGrams", "Serving weight (g)")}
                </div>
                <div className="form-actions">
                  <button
                    className="button"
                    type="button"
                    disabled={loading}
                    onClick={() => createIngredient(true)}
                  >
                    {loading ? "Saving..." : "Create and add to meal"}
                  </button>
                  <button
                    className="button button-secondary"
                    type="button"
                    disabled={loading}
                    onClick={() => createIngredient(false)}
                  >
                    Save ingredient only
                  </button>
                </div>
              </div>
            </details>

            <div className="form-actions">
              <button
                className="button"
                type="button"
                onClick={saveMeal}
                disabled={loading}
              >
                <IconCheck />
                {loading ? "Saving..." : editingMealId ? "Update meal" : "Save meal"}
              </button>
              <button
                className="button button-ghost"
                type="button"
                onClick={cancelMealBuilder}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Entries for the selected day */}
      <section className="card">
        <div className="card-header">
          <h2>Logged</h2>
          <div className="food-summary">
            <span className="pill pill-cal">{dayTotals.calories} kcal</span>
            <span className="pill pill-pro">{dayTotals.protein} g protein</span>
          </div>
        </div>
        {entries.length === 0 ? (
          <div className="empty-state">
            <IconBowl />
            <p>Nothing logged for this day yet.</p>
          </div>
        ) : (
          <ul className="list">
            {entries.map((entry) => {
              const macros = entryMacros(entry);
              return (
                <li key={entry.id} className="list-row">
                  {kindIcon(entry.type)}
                  <div className="list-main">
                    <div className="list-title">{entry.product.name}</div>
                    <div className="list-meta">{Math.round(entry.grams)} g</div>
                  </div>
                  <div className="row" style={{ flexWrap: "nowrap", gap: 14 }}>
                    <div className="list-macros">
                      <span className="macro cal">
                        <strong>{macros.calories}</strong>
                        <small>kcal</small>
                      </span>
                      <span className="macro pro">
                        <strong>{macros.protein}</strong>
                        <small>g protein</small>
                      </span>
                    </div>
                    <div className="list-actions">
                      <button
                        className="icon-button"
                        type="button"
                        aria-label={`Edit ${entry.product.name}`}
                        onClick={() => startEditing(entry)}
                      >
                        <IconEdit />
                      </button>
                      <button
                        className="icon-button danger"
                        type="button"
                        aria-label={`Delete ${entry.product.name}`}
                        onClick={() => deleteEntry(entry.id)}
                      >
                        <IconTrash />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Selected food sheet */}
      {selectedFood && (
        <Sheet
          title={selectedFood.name}
          subtitle={
            <span className="row" style={{ gap: 6 }}>
              <span className="pill">{kindLabel(selectedFood.kind)}</span>
              {selectedFood.kind !== "meal" ? (
                <>
                  <span className="pill pill-cal">
                    {Math.round(selectedFood.caloriesPer100g || 0)} kcal / 100 g
                  </span>
                  <span className="pill pill-pro">
                    {Math.round(selectedFood.proteinPer100g || 0)} g protein / 100 g
                  </span>
                </>
              ) : null}
            </span>
          }
          onClose={closeSelectedFood}
        >
          <div className="stack">
            {selectedFood.kind === "meal" ? (
              <div className="card-inset">
                <p className="text-muted">
                  {selectedFood.ingredients?.length || 0} ingredients. Logs the
                  whole meal using the saved amounts.
                </p>
                <button
                  className="button button-block"
                  type="button"
                  onClick={logNow}
                  disabled={loading}
                >
                  <IconPlus />
                  {loading ? "Logging..." : "Log full meal"}
                </button>
              </div>
            ) : (
              <>
                {getServingWeight(selectedFood) && !hasUnits(selectedFood) ? (
                  <div className="text-muted">
                    1 {getServingLabel(selectedFood)} ={" "}
                    {Number(getServingWeight(selectedFood)).toFixed(0)} g
                    {selectedFood.caloriesPerServing
                      ? ` · ${Number(selectedFood.caloriesPerServing).toFixed(0)} kcal`
                      : ""}
                    {selectedFood.proteinPerServing
                      ? ` · ${Number(selectedFood.proteinPerServing).toFixed(0)} g protein`
                      : ""}
                  </div>
                ) : null}
                {hasUnits(selectedFood) ? (
                  <div className="text-muted">
                    1 {selectedFood.unitName} ={" "}
                    {Number(selectedFood.gramsPerUnit).toFixed(0)} g
                    {selectedFood.caloriesPerUnit
                      ? ` · ${Number(selectedFood.caloriesPerUnit).toFixed(0)} kcal`
                      : ""}
                  </div>
                ) : null}

                <div className="card-inset stack">
                  <h4 style={{ margin: 0 }}>
                    {date === todayLocal()
                      ? "Log to today"
                      : `Log to ${new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`}
                  </h4>
                  {hasUnits(selectedFood) ? (
                    <div className="segmented" role="group" aria-label="Measure">
                      <button
                        type="button"
                        aria-pressed={logMeasureMode === "units"}
                        onClick={() => setLogMeasureMode("units")}
                      >
                        {selectedFood.unitName}
                      </button>
                      <button
                        type="button"
                        aria-pressed={logMeasureMode === "grams"}
                        onClick={() => setLogMeasureMode("grams")}
                      >
                        Grams
                      </button>
                    </div>
                  ) : getServingWeight(selectedFood) ? (
                    <div className="segmented" role="group" aria-label="Measure">
                      <button
                        type="button"
                        aria-pressed={logMeasureMode === "servings"}
                        onClick={() => setLogMeasureMode("servings")}
                      >
                        {getServingLabel(selectedFood)}
                      </button>
                      <button
                        type="button"
                        aria-pressed={logMeasureMode === "grams"}
                        onClick={() => setLogMeasureMode("grams")}
                      >
                        Grams
                      </button>
                    </div>
                  ) : null}
                  <div className="row" style={{ flexWrap: "nowrap" }}>
                    {logMeasureMode === "servings" &&
                    getServingWeight(selectedFood) &&
                    !hasUnits(selectedFood) ? (
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label={`Number of ${getServingLabel(selectedFood)} servings`}
                        min="0"
                        step="0.25"
                        value={unitsForLog}
                        onChange={(e) =>
                          setUnitsForLog(Math.max(0, Number(e.target.value)))
                        }
                      />
                    ) : hasUnits(selectedFood) && logMeasureMode === "units" ? (
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label={`Amount in ${selectedFood.unitName}`}
                        min="0"
                        step="0.01"
                        value={unitsForLog}
                        onChange={(e) =>
                          setUnitsForLog(Math.max(0, Number(e.target.value)))
                        }
                      />
                    ) : (
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label="Amount in grams"
                        value={gramsForLog}
                        onChange={(e) =>
                          setGramsForLog(Math.max(0, Number(e.target.value)))
                        }
                      />
                    )}
                    <button
                      className="button"
                      type="button"
                      onClick={logNow}
                      disabled={loading}
                    >
                      <IconPlus />
                      {loading ? "Logging..." : "Log"}
                    </button>
                  </div>
                </div>

                <div className="card-inset stack">
                  <h4 style={{ margin: 0 }}>
                    {buildingMeal ? "Add to current meal" : "Add to a new meal"}
                  </h4>
                  {hasUnits(selectedFood) ? (
                    <div className="segmented" role="group" aria-label="Measure">
                      <button
                        type="button"
                        aria-pressed={mealMeasureMode === "units"}
                        onClick={() => setMealMeasureMode("units")}
                      >
                        {selectedFood.unitName}
                      </button>
                      <button
                        type="button"
                        aria-pressed={mealMeasureMode === "grams"}
                        onClick={() => setMealMeasureMode("grams")}
                      >
                        Grams
                      </button>
                    </div>
                  ) : null}
                  <div className="row" style={{ flexWrap: "nowrap" }}>
                    {hasUnits(selectedFood) && mealMeasureMode === "units" ? (
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label={`Meal amount in ${selectedFood.unitName}`}
                        min="0"
                        step="0.01"
                        value={unitsForMeal}
                        onChange={(e) =>
                          setUnitsForMeal(Math.max(0, Number(e.target.value)))
                        }
                      />
                    ) : (
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label="Meal amount in grams"
                        value={gramsForMeal}
                        onChange={(e) =>
                          setGramsForMeal(Math.max(0, Number(e.target.value)))
                        }
                      />
                    )}
                    <button
                      className="button button-secondary"
                      type="button"
                      onClick={addSelectedToMeal}
                    >
                      <IconBowl />
                      Add to meal
                    </button>
                  </div>
                </div>
              </>
            )}

            {ingredientEditor &&
            selectedFood.kind === "ingredient" &&
            selectedFood.id === ingredientEditor.id ? (
              <div className="card-inset stack">
                <h4 style={{ margin: 0 }}>Edit ingredient</h4>
                <div className="grid-col-2">
                  <label>
                    Name
                    <input
                      type="text"
                      value={ingredientEditor.name}
                      onChange={(e) =>
                        setIngredientEditor((prev) =>
                          prev ? { ...prev, name: e.target.value } : prev,
                        )
                      }
                    />
                  </label>
                  {editorNumber("caloriesPer100g", "Calories per 100 g")}
                  {editorNumber("proteinPer100g", "Protein per 100 g")}
                  <label>
                    Unit name
                    <input
                      type="text"
                      value={ingredientEditor.unitName}
                      onChange={(e) =>
                        setIngredientEditor((prev) =>
                          prev ? { ...prev, unitName: e.target.value } : prev,
                        )
                      }
                      placeholder="e.g. rice cake"
                    />
                  </label>
                  {editorNumber("gramsPerUnit", "Grams per unit")}
                  {editorNumber("caloriesPerUnit", "Calories per unit")}
                  {editorNumber("proteinPerUnit", "Protein per unit")}
                  <label>
                    Serving name
                    <input
                      type="text"
                      value={ingredientEditor.servingName}
                      onChange={(e) =>
                        setIngredientEditor((prev) =>
                          prev ? { ...prev, servingName: e.target.value } : prev,
                        )
                      }
                      placeholder="e.g. medium apple"
                    />
                  </label>
                  {editorNumber("servingWeightGrams", "Serving weight (g)")}
                </div>
                <div className="form-actions">
                  <button
                    className="button"
                    type="button"
                    onClick={saveIngredientEdit}
                    disabled={loading}
                  >
                    Save changes
                  </button>
                  <button
                    className="button button-ghost"
                    type="button"
                    onClick={() => setIngredientEditor(null)}
                    disabled={loading}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : null}

            {selectedFood.kind !== "barcodeProduct" && !ingredientEditor ? (
              <div className="form-actions">
                <button
                  className="button button-secondary button-sm"
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    selectedFood.kind === "meal"
                      ? startEditMeal(selectedFood.id)
                      : startEditIngredient(selectedFood)
                  }
                >
                  <IconEdit />
                  {selectedFood.kind === "meal" ? "Edit meal" : "Edit ingredient"}
                </button>
                <button
                  className="button button-danger button-sm"
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    selectedFood.kind === "meal"
                      ? handleDeleteMeal(selectedFood.id)
                      : handleDeleteIngredient(selectedFood.id)
                  }
                >
                  <IconTrash />
                  {selectedFood.kind === "meal" ? "Delete meal" : "Delete ingredient"}
                </button>
              </div>
            ) : null}
          </div>
        </Sheet>
      )}

      {/* Edit entry sheet */}
      {editingEntryId && (
        <Sheet
          title="Edit amount"
          subtitle={editingEntry?.product?.name}
          onClose={() => setEditingEntryId(null)}
        >
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              saveEdit();
            }}
          >
            <label>
              Grams
              <input
                type="number"
                inputMode="decimal"
                value={editingGrams}
                onChange={(e) => setEditingGrams(Number(e.target.value))}
                autoFocus
              />
            </label>
            <div className="form-actions">
              <button className="button" type="submit">
                <IconCheck />
                Save
              </button>
              <button
                className="button button-ghost"
                type="button"
                onClick={() => setEditingEntryId(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        </Sheet>
      )}

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onDetected={handleScannedBarcode}
      />

      <Toast message={message} onDone={clearMessage} />
    </div>
  );
}
