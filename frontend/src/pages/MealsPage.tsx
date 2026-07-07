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
      // Add all ingredients from the meal to today's log
      for (const ingredient of meal.ingredients || []) {
        await logsApi.addEntry({
          date,
          productId: ingredient.product.id,
          grams: ingredient.grams,
        });
      }
      setMessage(`Added "${meal.name}" to ${date}`);
    } catch (err: any) {
      setMessage(err.message || "Unable to add meal");
    }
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
                  const totalCals = (meal.ingredients || []).reduce(
                    (sum: number, ing: any) =>
                      sum + (ing.product.caloriesPer100g * ing.grams) / 100,
                    0,
                  );
                  const totalProtein = (meal.ingredients || []).reduce(
                    (sum: number, ing: any) =>
                      sum + (ing.product.proteinPer100g * ing.grams) / 100,
                    0,
                  );
                  return (
                    <tr key={meal.id}>
                      <td>{meal.name}</td>
                      <td>{(meal.ingredients || []).length} items</td>
                      <td>{Math.round(totalCals)}</td>
                      <td>{Math.round(totalProtein)}</td>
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
