import { useEffect, useState } from "react";
import { logsApi } from "../api";
import { DashboardResponse } from "../types";

export default function DashboardPage() {
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const date = new Date().toISOString().slice(0, 10);
        const data = await logsApi.getDashboard(date);
        setDashboard(data as DashboardResponse);
      } catch (err: any) {
        setError(err.message || "Unable to load dashboard");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div className="page-shell">Loading dashboard...</div>;
  if (error) return <div className="page-shell error-box">{error}</div>;
  if (!dashboard) return null;

  const { goals, totals, entries, isWorkoutDay, date } = dashboard;
  const calorieProgress = Math.min(
    100,
    Math.round((totals.caloriesEaten / goals.calorieGoal) * 100),
  );
  const proteinProgress = Math.min(
    100,
    Math.round((totals.proteinEaten / goals.proteinGoal) * 100),
  );

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>Daily dashboard</h1>
          <p>
            {date} • {isWorkoutDay ? "Workout day" : "Rest day"}
          </p>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="stat-card">
          <strong>Calorie goal</strong>
          <p>{goals.calorieGoal} kcal</p>
          <div className="progress-bar">
            <div style={{ width: `${calorieProgress}%` }} />
          </div>
          <small>{totals.caloriesEaten} eaten</small>
        </div>
        <div className="stat-card">
          <strong>Protein goal</strong>
          <p>{goals.proteinGoal} g</p>
          <div className="progress-bar">
            <div style={{ width: `${proteinProgress}%` }} />
          </div>
          <small>{totals.proteinEaten} eaten</small>
        </div>
      </div>

      <section className="card">
        <h2>Today&apos;s food entries</h2>
        {entries.length === 0 ? (
          <p>No entries yet. Add products on the Log Food page.</p>
        ) : (
          <table className="table-list">
            <thead>
              <tr>
                <th>Product</th>
                <th>Grams</th>
                <th>Calories</th>
                <th>Protein</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => {
                const calories = Math.round(
                  entry.product.caloriesPer100g * (entry.grams / 100),
                );
                const protein = Math.round(
                  entry.product.proteinPer100g * (entry.grams / 100),
                );
                return (
                  <tr key={entry.id}>
                    <td>{entry.product.name}</td>
                    <td>{entry.grams} g</td>
                    <td>{calories}</td>
                    <td>{protein}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
