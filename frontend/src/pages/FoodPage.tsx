import { useEffect, useState } from "react";
import { logsApi, foodsApi, mealsApi } from "../api";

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
  const [logMeasureMode, setLogMeasureMode] = useState<"grams" | "units">(
    "grams",
  );

  // Barcode fallback state
  const [showBarcodeCreator, setShowBarcodeCreator] = useState(false);
  const [barcodeCreatorData, setBarcodeCreatorData] = useState({
    barcode: "",
    name: "",
    brand: "",
    caloriesPer100g: 0,
    proteinPer100g: 0,
  });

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
  }>(null);

  // Log state
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [entries, setEntries] = useState<any[]>([]);
  const [isWorkoutDay, setIsWorkoutDay] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editingGrams, setEditingGrams] = useState(0);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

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
        setBarcodeCreatorData({ ...barcodeCreatorData, barcode: searchInput });
        setShowBarcodeCreator(true);
        setMessage("Barcode not found. Create it now.");
      }
    } catch (err: any) {
      if (/^\d+$/.test(searchInput)) {
        // Barcode lookup failed - show creator
        setBarcodeCreatorData({ ...barcodeCreatorData, barcode: searchInput });
        setShowBarcodeCreator(true);
        setMessage("Barcode not found. Create it now.");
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
      const payload =
        selectedFood.kind === "meal"
          ? { mealId: selectedFood.id, date }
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
      barcodeCreatorData.proteinPer100g < 0
    ) {
      setMessage("Barcode, name, calories, and protein required");
      return;
    }

    setMessage("");
    setLoading(true);
    try {
      await foodsApi.createBarcodeProduct(barcodeCreatorData);
      setBarcodeCreatorData({
        barcode: "",
        name: "",
        brand: "",
        caloriesPer100g: 0,
        proteinPer100g: 0,
      });
      setShowBarcodeCreator(false);
      setMessage("✓ Barcode product created");
      // Refresh search
      await handleSearch();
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

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>Food logging</h1>
          <p>Unified search hub with interactive meal builder studio.</p>
        </div>
      </div>

      {/* Date and workout toggle */}
      <section className="card">
        <div className="grid-col-2">
          <label>
            Select date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <button
            className="button button-secondary"
            onClick={toggleWorkout}
            type="button"
          >
            {isWorkoutDay ? "💪 Workout day" : "☕ Rest day"}
          </button>
        </div>
      </section>

      {/* Unified Search Hub */}
      <section className="card">
        <h2>Add Food</h2>
        <form onSubmit={handleSearch}>
          <div className="grid-col-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search ingredients, barcodes, or meals..."
              autoFocus
            />
            <button
              className="button button-secondary"
              type="submit"
              disabled={loading}
            >
              {loading ? "Searching..." : "Search"}
            </button>
          </div>
        </form>

        {/* Tab filters */}
        <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
          {(["everything", "my-meals", "whole-ingredients"] as const).map(
            (tab) => (
              <button
                key={tab}
                className={`button ${searchTab === tab ? "" : "button-secondary"}`}
                onClick={() => {
                  setSearchTab(tab);
                  if (searchInput.trim()) {
                    handleSearch(undefined, tab);
                  }
                }}
                type="button"
              >
                {tab === "everything"
                  ? "Everything"
                  : tab === "my-meals"
                    ? "🍽️ My Meals"
                    : "🥗 Ingredients"}
              </button>
            ),
          )}
        </div>

        {message ? (
          <div className="form-note" style={{ marginTop: "12px" }}>
            {message}
          </div>
        ) : null}
      </section>

      {/* Search results */}
      {searchResults.length > 0 && !selectedFood && (
        <section className="card">
          <h3>Results ({searchResults.length})</h3>
          <div className="table-wrapper">
            <table className="table-list">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Type</th>
                  <th>Calories/100g</th>
                  <th>Protein/100g</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {searchResults.map((food) => (
                  <tr key={`${food.kind}-${food.id}`}>
                    <td>
                      {food.name}
                      {food.barcode ? (
                        <div style={{ fontSize: "0.8em", color: "#666" }}>
                          📦 {food.barcode}
                        </div>
                      ) : null}
                      {food.brand ? (
                        <div style={{ fontSize: "0.8em", color: "#666" }}>
                          {food.brand}
                        </div>
                      ) : null}
                    </td>
                    <td>
                      {food.kind === "meal"
                        ? "🍽️ Meal"
                        : food.kind === "barcodeProduct"
                          ? "📦 Barcode"
                          : "🥗 Ingredient"}
                    </td>
                    <td>
                      {food.caloriesPer100g
                        ? Math.round(food.caloriesPer100g)
                        : "-"}
                    </td>
                    <td>
                      {food.proteinPer100g
                        ? Math.round(food.proteinPer100g)
                        : "-"}
                    </td>
                    <td>
                      <button
                        className="button button-secondary"
                        type="button"
                        onClick={() => {
                          setSelectedFood(food);
                          setLogMeasureMode(
                            food.kind === "ingredient" && !!food.gramsPerUnit
                              ? "units"
                              : "grams",
                          );
                        }}
                      >
                        Select
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Selected food actions */}
      {selectedFood && (
        <section className="card">
          <h3>{selectedFood.name}</h3>
          <div
            style={{
              padding: "12px",
              backgroundColor: "#f5f5f5",
              borderRadius: "4px",
              marginBottom: "12px",
            }}
          >
            {selectedFood.kind === "meal" ? (
              <p>
                Composite meal with {selectedFood.ingredients?.length || 0}{" "}
                ingredients
              </p>
            ) : (
              <>
                <p>Calories: {selectedFood.caloriesPer100g} / 100g</p>
                <p>Protein: {selectedFood.proteinPer100g}g / 100g</p>
                {selectedFood.kind === "ingredient" &&
                selectedFood.unitName &&
                selectedFood.gramsPerUnit ? (
                  <p>
                    Unit: 1 {selectedFood.unitName} ={" "}
                    {Number(selectedFood.gramsPerUnit).toFixed(2)}g
                    {selectedFood.caloriesPerUnit
                      ? `, ${Number(selectedFood.caloriesPerUnit).toFixed(2)} kcal`
                      : ""}
                  </p>
                ) : null}
              </>
            )}
          </div>

          {selectedFood.kind === "meal" ? (
            <div
              style={{
                display: "flex",
                gap: "8px",
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              <span className="form-note">
                Logs full meal automatically (uses ingredient totals)
              </span>
              <button
                className="button"
                type="button"
                onClick={logNow}
                disabled={loading}
              >
                {loading ? "Adding..." : "Log full meal"}
              </button>
            </div>
          ) : (
            <div className="grid-col-3">
              {selectedFood.kind === "ingredient" &&
              selectedFood.unitName &&
              selectedFood.gramsPerUnit ? (
                <label>
                  Amount type (Log)
                  <select
                    value={logMeasureMode}
                    onChange={(e) =>
                      setLogMeasureMode(e.target.value as "grams" | "units")
                    }
                  >
                    <option value="units">
                      Units ({selectedFood.unitName})
                    </option>
                    <option value="grams">Grams</option>
                  </select>
                </label>
              ) : null}
              {selectedFood.kind === "ingredient" &&
              logMeasureMode === "units" &&
              selectedFood.unitName ? (
                <label>
                  Units ({selectedFood.unitName})
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={unitsForLog}
                    onChange={(e) =>
                      setUnitsForLog(Math.max(0, Number(e.target.value)))
                    }
                  />
                </label>
              ) : (
                <label>
                  Grams
                  <input
                    type="number"
                    value={gramsForLog}
                    onChange={(e) =>
                      setGramsForLog(Math.max(0, Number(e.target.value)))
                    }
                  />
                </label>
              )}
              <div>
                <button
                  className="button"
                  type="button"
                  onClick={logNow}
                  disabled={loading}
                >
                  {loading ? "Adding..." : "Log now"}
                </button>
              </div>
            </div>
          )}

          {selectedFood.kind !== "meal" && (
            <div className="grid-col-3">
              {selectedFood.kind === "ingredient" &&
              selectedFood.unitName &&
              selectedFood.gramsPerUnit ? (
                <label>
                  Amount type (Meal)
                  <select
                    value={mealMeasureMode}
                    onChange={(e) =>
                      setMealMeasureMode(e.target.value as "grams" | "units")
                    }
                  >
                    <option value="units">
                      Units ({selectedFood.unitName})
                    </option>
                    <option value="grams">Grams</option>
                  </select>
                </label>
              ) : null}
              {selectedFood.kind === "ingredient" &&
              mealMeasureMode === "units" &&
              selectedFood.unitName ? (
                <label>
                  Units ({selectedFood.unitName})
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={unitsForMeal}
                    onChange={(e) =>
                      setUnitsForMeal(Math.max(0, Number(e.target.value)))
                    }
                  />
                </label>
              ) : (
                <label>
                  Grams
                  <input
                    type="number"
                    value={gramsForMeal}
                    onChange={(e) =>
                      setGramsForMeal(Math.max(0, Number(e.target.value)))
                    }
                  />
                </label>
              )}
              <div>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={addToMeal}
                >
                  Add to meal
                </button>
              </div>
            </div>
          )}
          <div
            style={{
              display: "flex",
              gap: "8px",
              marginTop: "8px",
              flexWrap: "wrap",
            }}
          >
            {selectedFood.kind === "meal" && (
              <>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => startEditMeal(selectedFood.id)}
                  disabled={loading}
                >
                  Edit meal
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => handleDeleteMeal(selectedFood.id)}
                  disabled={loading}
                >
                  Delete meal
                </button>
              </>
            )}
            {selectedFood.kind === "ingredient" && (
              <>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => startEditIngredient(selectedFood)}
                  disabled={loading}
                >
                  Edit ingredient
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => handleDeleteIngredient(selectedFood.id)}
                  disabled={loading}
                >
                  Delete ingredient
                </button>
              </>
            )}
          </div>

          {ingredientEditor &&
            selectedFood.kind === "ingredient" &&
            selectedFood.id === ingredientEditor.id && (
              <div
                style={{
                  marginTop: "12px",
                  padding: "12px",
                  border: "1px solid #d6deeb",
                  borderRadius: "8px",
                  backgroundColor: "#f7f9fc",
                }}
              >
                <h4 style={{ marginTop: 0 }}>Edit ingredient</h4>
                <div className="grid-col-2" style={{ marginBottom: "8px" }}>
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
                  <label>
                    Calories / 100g
                    <input
                      type="number"
                      min="0"
                      value={ingredientEditor.caloriesPer100g}
                      onChange={(e) =>
                        setIngredientEditor((prev) =>
                          prev
                            ? {
                                ...prev,
                                caloriesPer100g: Math.max(
                                  0,
                                  Number(e.target.value),
                                ),
                              }
                            : prev,
                        )
                      }
                    />
                  </label>
                </div>
                <div className="grid-col-2" style={{ marginBottom: "8px" }}>
                  <label>
                    Protein / 100g
                    <input
                      type="number"
                      min="0"
                      value={ingredientEditor.proteinPer100g}
                      onChange={(e) =>
                        setIngredientEditor((prev) =>
                          prev
                            ? {
                                ...prev,
                                proteinPer100g: Math.max(
                                  0,
                                  Number(e.target.value),
                                ),
                              }
                            : prev,
                        )
                      }
                    />
                  </label>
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
                      placeholder="e.g., ricecake"
                    />
                  </label>
                </div>
                <div className="grid-col-2" style={{ marginBottom: "8px" }}>
                  <label>
                    Grams per unit
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={ingredientEditor.gramsPerUnit}
                      onChange={(e) =>
                        setIngredientEditor((prev) =>
                          prev
                            ? {
                                ...prev,
                                gramsPerUnit: Math.max(
                                  0,
                                  Number(e.target.value),
                                ),
                              }
                            : prev,
                        )
                      }
                    />
                  </label>
                  <label>
                    Calories per unit
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={ingredientEditor.caloriesPerUnit}
                      onChange={(e) =>
                        setIngredientEditor((prev) =>
                          prev
                            ? {
                                ...prev,
                                caloriesPerUnit: Math.max(
                                  0,
                                  Number(e.target.value),
                                ),
                              }
                            : prev,
                        )
                      }
                    />
                  </label>
                </div>
                <div className="grid-col-2" style={{ marginBottom: "8px" }}>
                  <label>
                    Protein per unit
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={ingredientEditor.proteinPerUnit}
                      onChange={(e) =>
                        setIngredientEditor((prev) =>
                          prev
                            ? {
                                ...prev,
                                proteinPerUnit: Math.max(
                                  0,
                                  Number(e.target.value),
                                ),
                              }
                            : prev,
                        )
                      }
                    />
                  </label>
                </div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button
                    className="button"
                    type="button"
                    onClick={saveIngredientEdit}
                    disabled={loading}
                  >
                    Save changes
                  </button>
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => setIngredientEditor(null)}
                    disabled={loading}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          <button
            className="button button-secondary"
            type="button"
            onClick={() => {
              setSelectedFood(null);
              setGramsForLog(100);
              setUnitsForLog(1);
              setLogMeasureMode("grams");
              setIngredientEditor(null);
            }}
            style={{ marginTop: "8px" }}
          >
            Clear
          </button>
        </section>
      )}

      {/* Barcode fallback creator */}
      {showBarcodeCreator && (
        <section
          className="card"
          style={{
            backgroundColor: "#fff9e6",
            borderLeft: "4px solid #ff9800",
          }}
        >
          <h3>📦 Create New Barcode Product</h3>
          <p>This barcode wasn't found. Add it to your database:</p>

          <div className="grid-col-2">
            <label>
              Barcode
              <input
                type="text"
                value={barcodeCreatorData.barcode}
                onChange={(e) =>
                  setBarcodeCreatorData({
                    ...barcodeCreatorData,
                    barcode: e.target.value,
                  })
                }
                disabled
              />
            </label>
            <label>
              Brand
              <input
                type="text"
                value={barcodeCreatorData.brand}
                onChange={(e) =>
                  setBarcodeCreatorData({
                    ...barcodeCreatorData,
                    brand: e.target.value,
                  })
                }
                placeholder="Optional"
              />
            </label>
            <label>
              Product name
              <input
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
              Calories / 100g
              <input
                type="number"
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
              Protein / 100g
              <input
                type="number"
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
          </div>

          <div className="grid-col-2">
            <button
              className="button"
              type="button"
              onClick={createBarcodeProduct}
              disabled={loading}
            >
              {loading ? "Creating..." : "Create product"}
            </button>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => {
                setShowBarcodeCreator(false);
                setBarcodeCreatorData({
                  ...barcodeCreatorData,
                  barcode: "",
                  name: "",
                  brand: "",
                });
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
          <button
            className="button"
            type="button"
            onClick={() => setBuildingMeal(true)}
          >
            🍽️ Build a Meal
          </button>
        ) : (
          <>
            <h2>{editingMealId ? "Edit Meal" : "Meal Builder Studio"}</h2>

            {/* Live macro banner */}
            {mealMacros && (
              <div
                style={{
                  display: "flex",
                  gap: "12px",
                  padding: "16px",
                  backgroundColor: "#e3f2fd",
                  borderRadius: "8px",
                  marginBottom: "16px",
                  animation: "pulse 0.3s ease-in-out",
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "0.9em", color: "#666" }}>
                    Calories
                  </div>
                  <div
                    style={{
                      fontSize: "24px",
                      fontWeight: "bold",
                      color: "#1976d2",
                    }}
                  >
                    {mealMacros.totalCalories}
                  </div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "0.9em", color: "#666" }}>
                    Protein
                  </div>
                  <div
                    style={{
                      fontSize: "24px",
                      fontWeight: "bold",
                      color: "#388e3c",
                    }}
                  >
                    {mealMacros.totalProtein}g
                  </div>
                </div>
              </div>
            )}

            {/* Meal name */}
            <label style={{ marginBottom: "16px" }}>
              Meal name
              <input
                type="text"
                value={mealName}
                onChange={(e) => setMealName(e.target.value)}
                placeholder="e.g., Post-Workout Shake"
              />
            </label>

            {/* Add ingredient search */}
            <div style={{ marginBottom: "16px" }}>
              <label>
                Search & add ingredients
                <input
                  type="text"
                  value={ingredientSearchInput}
                  onChange={(e) => {
                    setIngredientSearchInput(e.target.value);
                    searchIngredients(e.target.value);
                  }}
                  placeholder="Type ingredient name..."
                />
              </label>

              {ingredientSearchResults.length > 0 && (
                <div
                  style={{
                    marginTop: "8px",
                    border: "1px solid #ddd",
                    borderRadius: "4px",
                  }}
                >
                  {ingredientSearchResults.map((ing) => (
                    <button
                      key={ing.id}
                      type="button"
                      onClick={() => addIngredientToMeal(ing)}
                      style={{
                        display: "block",
                        width: "100%",
                        padding: "8px",
                        border: "none",
                        borderBottom: "1px solid #eee",
                        textAlign: "left",
                        cursor: "pointer",
                        backgroundColor: "transparent",
                      }}
                    >
                      {ing.name}
                    </button>
                  ))}
                </div>
              )}

              <div
                style={{
                  marginTop: "12px",
                  padding: "12px",
                  backgroundColor: "#f7f9fc",
                  borderRadius: "8px",
                  border: "1px dashed #c9d2e3",
                }}
              >
                <h4 style={{ marginTop: 0, marginBottom: "8px" }}>
                  Can’t find it? Create ingredient
                </h4>
                <div className="grid-col-2" style={{ marginBottom: "8px" }}>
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
                      placeholder="e.g., Cooked Lentils"
                    />
                  </label>
                  <label>
                    Grams for this meal
                    <input
                      type="number"
                      min="0"
                      value={newIngredientData.grams}
                      onChange={(e) =>
                        setNewIngredientData((prev) => ({
                          ...prev,
                          grams: Math.max(0, Number(e.target.value)),
                        }))
                      }
                    />
                  </label>
                </div>
                <div className="grid-col-2" style={{ marginBottom: "8px" }}>
                  <label>
                    Calories / 100g
                    <input
                      type="number"
                      min="0"
                      value={newIngredientData.caloriesPer100g}
                      onChange={(e) =>
                        setNewIngredientData((prev) => ({
                          ...prev,
                          caloriesPer100g: Math.max(0, Number(e.target.value)),
                        }))
                      }
                    />
                  </label>
                  <label>
                    Protein / 100g
                    <input
                      type="number"
                      min="0"
                      value={newIngredientData.proteinPer100g}
                      onChange={(e) =>
                        setNewIngredientData((prev) => ({
                          ...prev,
                          proteinPer100g: Math.max(0, Number(e.target.value)),
                        }))
                      }
                    />
                  </label>
                </div>
                <div className="grid-col-2" style={{ marginBottom: "8px" }}>
                  <label>
                    Unit name (optional)
                    <input
                      type="text"
                      value={newIngredientData.unitName}
                      onChange={(e) =>
                        setNewIngredientData((prev) => ({
                          ...prev,
                          unitName: e.target.value,
                        }))
                      }
                      placeholder="e.g., ricecake"
                    />
                  </label>
                  <label>
                    Grams per unit
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={newIngredientData.gramsPerUnit}
                      onChange={(e) =>
                        setNewIngredientData((prev) => ({
                          ...prev,
                          gramsPerUnit: Math.max(0, Number(e.target.value)),
                        }))
                      }
                    />
                  </label>
                </div>
                <div className="grid-col-2" style={{ marginBottom: "8px" }}>
                  <label>
                    Calories per unit (optional)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={newIngredientData.caloriesPerUnit}
                      onChange={(e) =>
                        setNewIngredientData((prev) => ({
                          ...prev,
                          caloriesPerUnit: Math.max(0, Number(e.target.value)),
                        }))
                      }
                    />
                  </label>
                  <label>
                    Protein per unit (optional)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={newIngredientData.proteinPerUnit}
                      onChange={(e) =>
                        setNewIngredientData((prev) => ({
                          ...prev,
                          proteinPerUnit: Math.max(0, Number(e.target.value)),
                        }))
                      }
                    />
                  </label>
                </div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button
                    className="button button-secondary"
                    type="button"
                    disabled={loading}
                    onClick={() => createIngredient(false)}
                  >
                    {loading ? "Saving..." : "Save ingredient only"}
                  </button>
                  <button
                    className="button"
                    type="button"
                    disabled={loading}
                    onClick={() => createIngredient(true)}
                  >
                    {loading ? "Saving..." : "Create & add to meal"}
                  </button>
                </div>
              </div>
            </div>

            {/* Ingredients list with editable grams */}
            {mealIngredients.length > 0 && (
              <div style={{ marginBottom: "16px" }}>
                <h4>Ingredients</h4>
                <div className="table-wrapper">
                  <table className="table-list">
                    <thead>
                      <tr>
                        <th>Ingredient</th>
                        <th>Amount</th>
                        <th>Calories</th>
                        <th>Protein</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {mealIngredients.map((ing) => {
                        const displayGrams =
                          ing.measureMode === "units" &&
                          ing.units !== undefined &&
                          ing.gramsPerUnit
                            ? ing.units * ing.gramsPerUnit
                            : ing.grams || 0;
                        return (
                          <tr key={ing.id}>
                            <td>{ing.name}</td>
                            <td>
                              {ing.gramsPerUnit ? (
                                <>
                                  {ing.measureMode === "units" ? (
                                    <input
                                      type="number"
                                      value={ing.units || 1}
                                      onChange={(e) =>
                                        updateMealIngredientUnits(
                                          ing.id,
                                          Number(e.target.value),
                                        )
                                      }
                                      style={{ width: "60px" }}
                                      min="0"
                                      step="0.01"
                                    />
                                  ) : (
                                    <input
                                      type="number"
                                      value={ing.grams || 0}
                                      onChange={(e) =>
                                        updateMealIngredientGrams(
                                          ing.id,
                                          Number(e.target.value),
                                        )
                                      }
                                      style={{ width: "60px" }}
                                      min="0"
                                    />
                                  )}
                                  <select
                                    value={ing.measureMode || "grams"}
                                    onChange={(e) =>
                                      updateMealIngredientMeasureMode(
                                        ing.id,
                                        e.target.value as "grams" | "units",
                                      )
                                    }
                                    style={{ marginLeft: "4px" }}
                                  >
                                    <option value="units">
                                      {ing.unitName || "units"}
                                    </option>
                                    <option value="grams">g</option>
                                  </select>
                                </>
                              ) : (
                                <input
                                  type="number"
                                  value={ing.grams || 0}
                                  onChange={(e) =>
                                    updateMealIngredientGrams(
                                      ing.id,
                                      Number(e.target.value),
                                    )
                                  }
                                  style={{ width: "60px" }}
                                  min="0"
                                />
                              )}
                            </td>
                            <td>
                              {Math.round(
                                (ing.caloriesPer100g * displayGrams) / 100,
                              )}
                            </td>
                            <td>
                              {Math.round(
                                (ing.proteinPer100g * displayGrams) / 100,
                              )}
                              g
                            </td>
                            <td>
                              <button
                                className="button button-secondary"
                                type="button"
                                onClick={() => removeFromMeal(ing.id)}
                              >
                                ✕
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Save/Cancel */}
            <div className="grid-col-2">
              <button
                className="button"
                type="button"
                onClick={saveMeal}
                disabled={loading}
              >
                {loading
                  ? "Saving..."
                  : editingMealId
                    ? "✓ Update meal"
                    : "✓ Save meal"}
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  setBuildingMeal(false);
                  setEditingMealId(null);
                  setMealName("");
                  setMealIngredients([]);
                  setIngredientSearchInput("");
                }}
              >
                Cancel
              </button>
            </div>
          </>
        )}
      </section>

      {/* Today's log */}
      <section className="card">
        <h2>Today's Entries</h2>

        {editingEntryId ? (
          <div className="grid-col-2" style={{ marginBottom: "16px" }}>
            <label>
              Grams
              <input
                type="number"
                value={editingGrams}
                onChange={(e) => setEditingGrams(Number(e.target.value))}
              />
            </label>
            <div style={{ display: "flex", gap: "8px" }}>
              <button className="button" type="button" onClick={saveEdit}>
                ✓ Save
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setEditingEntryId(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : null}

        <div className="table-wrapper">
          <table className="table-list">
            <thead>
              <tr>
                <th>Food</th>
                <th>Grams</th>
                <th>Calories</th>
                <th>Protein</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    style={{ textAlign: "center", color: "#999" }}
                  >
                    No entries yet
                  </td>
                </tr>
              ) : (
                entries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{entry.product.name}</td>
                    <td>{entry.grams}g</td>
                    <td>
                      {Math.round(
                        entry.product.caloriesPer100g * (entry.grams / 100),
                      )}
                    </td>
                    <td>
                      {Math.round(
                        entry.product.proteinPer100g * (entry.grams / 100),
                      )}
                      g
                    </td>
                    <td>
                      <button
                        className="button button-secondary"
                        type="button"
                        onClick={() => startEditing(entry)}
                      >
                        Edit
                      </button>
                      <button
                        className="button button-secondary"
                        type="button"
                        onClick={() => deleteEntry(entry.id)}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <style>{`
        @keyframes pulse {
          0% { opacity: 0.8; }
          50% { opacity: 1; }
          100% { opacity: 0.8; }
        }
      `}</style>
    </div>
  );
}
