import { useEffect, useState } from "react";
import { mealsApi, logsApi } from "../api";

export default function MealsPage() {
  const [meals, setMeals] = useState<any[]>([]);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadMeals();
  }, []);

  const loadMeals = async () => {
    const data = await mealsApi.listMeals();
    setMeals(data || []);
  };

  const addMealToLog = async (meal: any) => {
    setMessage("");
    try {
      await logsApi.addEntry({
        date,
        mealId: meal.id,
      });
      setMessage(`Added "${meal.name}" to ${date}`);
    } catch (err: any) {
      setMessage(err.message || "Unable to add meal");
    }
  };

  const getMealCalories = (meal: any) => {
    if (typeof meal?.totalCalories === "number") {
      return Math.round(meal.totalCalories);
    }

    const ingredients = Array.isArray(meal?.ingredients)
      ? meal.ingredients
      : [];
    return Math.round(
      ingredients.reduce((sum: number, item: any) => {
        const food = item?.ingredient ?? item?.product;
        const caloriesPer100g = Number(food?.caloriesPer100g || 0);
        const grams = Number(item?.grams || 0);
        return sum + (caloriesPer100g * grams) / 100;
      }, 0),
    );
  };

  const getMealProtein = (meal: any) => {
    if (typeof meal?.totalProtein === "number") {
      return Math.round(meal.totalProtein);
    }

    const ingredients = Array.isArray(meal?.ingredients)
      ? meal.ingredients
      : [];
    return Math.round(
      ingredients.reduce((sum: number, item: any) => {
        const food = item?.ingredient ?? item?.product;
        const proteinPer100g = Number(food?.proteinPer100g || 0);
        const grams = Number(item?.grams || 0);
        return sum + (proteinPer100g * grams) / 100;
      }, 0),
    );
  };

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>Saved meals</h1>
          <p>
            View your meal templates. Create new meals in the Food & Meals
            section.
          </p>
        </div>
      </div>

      <section className="card">
        <label>
          Log meal to date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        {message && <div className="form-note">{message}</div>}
      </section>

      <section className="card">
        <h2>Your meals</h2>
        {meals.length === 0 ? (
          <p>No meals created yet. Go to Food & Meals to create one.</p>
        ) : (
          <div className="table-wrapper">
            <table className="table-list">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Ingredients</th>
                  <th>Calories</th>
                  <th>Protein</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {meals.map((meal) => {
                  const ingredientCount = Array.isArray(meal.ingredients)
                    ? meal.ingredients.length
                    : 0;
                  return (
                    <tr key={meal.id}>
                      <td>{meal.name}</td>
                      <td>{ingredientCount} items</td>
                      <td>{getMealCalories(meal)}</td>
                      <td>{getMealProtein(meal)}</td>
                      <td>
                        <button
                          className="button button-secondary"
                          type="button"
                          onClick={() => addMealToLog(meal)}
                        >
                          Add to today
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
