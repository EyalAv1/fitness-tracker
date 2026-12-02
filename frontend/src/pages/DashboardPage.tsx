import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { logsApi } from "../api";
import { todayLocal } from "../date";
import { useAuth } from "../AuthContext";
import { DashboardResponse } from "../types";
import {
  IconBarcode,
  IconBolt,
  IconBowl,
  IconDumbbell,
  IconFlame,
  IconLeaf,
  IconMoon,
  IconPlus,
  IconTrophy,
} from "../components/Icons";
import { PageLoading, ProgressRings } from "../components/ui";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function motivationFor(calPct: number, proPct: number, proteinLeft: number) {
  if (calPct >= 100 && proPct >= 100) {
    return { icon: IconTrophy, text: "Both goals hit. That's a full day." };
  }
  if (proPct >= 100) {
    return { icon: IconTrophy, text: "Protein goal reached. Nice work." };
  }
  if (calPct === 0 && proPct === 0) {
    return { icon: IconBolt, text: "Fresh start. Log your first meal." };
  }
  if (proPct >= 75) {
    return {
      icon: IconFlame,
      text: `Almost there: ${proteinLeft} g of protein to go.`,
    };
  }
  if (proPct >= 40) {
    return { icon: IconFlame, text: "Good pace. Keep the protein coming." };
  }
  return { icon: IconBolt, text: "Every meal counts. Keep logging." };
}

const kindIcon = (type?: string) =>
  type === "meal" ? (
    <span className="list-icon meal">
      <IconBowl />
    </span>
  ) : type === "barcodeProduct" ? (
    <span className="list-icon barcode">
      <IconBarcode />
    </span>
  ) : (
    <span className="list-icon ingredient">
      <IconLeaf />
    </span>
  );

export default function DashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        const date = todayLocal();
        const data = await logsApi.getDashboard(date);
        setDashboard(data as DashboardResponse);
      } catch (err: any) {
        setError(err.message || "Couldn't load today's data. Try refreshing.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <PageLoading label="Loading dashboard" />;
  if (error)
    return (
      <div className="page-shell">
        <div className="form-error">{error}</div>
      </div>
    );
  if (!dashboard) return null;

  const { goals, totals, entries, isWorkoutDay, date } = dashboard;
  const caloriesEaten = Math.round(totals.caloriesEaten);
  const proteinEaten = Math.round(totals.proteinEaten);
  const calPct = goals.calorieGoal
    ? Math.round((caloriesEaten / goals.calorieGoal) * 100)
    : 0;
  const proPct = goals.proteinGoal
    ? Math.round((proteinEaten / goals.proteinGoal) * 100)
    : 0;
  const caloriesLeft = Math.max(0, goals.calorieGoal - caloriesEaten);
  const proteinLeft = Math.max(0, goals.proteinGoal - proteinEaten);
  const motivation = motivationFor(calPct, proPct, proteinLeft);
  const MotivationIcon = motivation.icon;
  const prettyDate = new Date(`${date}T00:00:00`).toLocaleDateString(
    undefined,
    { weekday: "long", month: "long", day: "numeric" },
  );
  const firstName = (user?.name || "").split(" ")[0];

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>
            {greeting()}
            {firstName ? `, ${firstName}` : ""}
          </h1>
          <p>{prettyDate}</p>
        </div>
        <div className="row">
          <span className={`pill ${isWorkoutDay ? "pill-cal" : ""}`}>
            {isWorkoutDay ? <IconDumbbell /> : <IconMoon />}
            {isWorkoutDay ? "Workout day" : "Rest day"}
          </span>
        </div>
      </div>

      <section className="card hero-card" aria-label="Today's progress">
        <ProgressRings
          rings={[
            {
              value: caloriesEaten,
              goal: goals.calorieGoal,
              color: "var(--cal)",
            },
            {
              value: proteinEaten,
              goal: goals.proteinGoal,
              color: "var(--pro)",
            },
          ]}
        >
          <strong>{caloriesLeft}</strong>
          <span>kcal left</span>
        </ProgressRings>

        <div className="goal-stats">
          <div className="goal-stat">
            <div className="goal-stat-head">
              <span className="goal-stat-label text-cal">Calories</span>
              <span className="goal-stat-value">
                {caloriesEaten}
                <small> / {goals.calorieGoal} kcal</small>
              </span>
            </div>
            <div className="progress-bar cal">
              <div style={{ width: `${Math.min(100, calPct)}%` }} />
            </div>
            <span className="goal-stat-foot">
              {calPct > 100
                ? `${caloriesEaten - goals.calorieGoal} kcal over goal`
                : `${calPct}% of daily goal`}
            </span>
          </div>

          <div className="goal-stat">
            <div className="goal-stat-head">
              <span className="goal-stat-label text-pro">Protein</span>
              <span className="goal-stat-value">
                {proteinEaten}
                <small> / {goals.proteinGoal} g</small>
              </span>
            </div>
            <div className="progress-bar">
              <div style={{ width: `${Math.min(100, proPct)}%` }} />
            </div>
            <span className="goal-stat-foot">
              {proteinLeft > 0 ? `${proteinLeft} g to go` : "Goal reached"}
            </span>
          </div>

          <div className="motivation">
            <MotivationIcon />
            {motivation.text}
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>Today's food</h2>
          <Link to="/food" className="button button-sm">
            <IconPlus />
            Log food
          </Link>
        </div>
        {entries.length === 0 ? (
          <div className="empty-state">
            <IconBowl />
            <p>Nothing logged yet today. Search a food or scan a barcode to start.</p>
          </div>
        ) : (
          <ul className="list">
            {entries.map((entry: any) => {
              const calories = Math.round(
                entry.calories ??
                  entry.product.caloriesPer100g * (entry.grams / 100),
              );
              const protein = Math.round(
                entry.protein ??
                  entry.product.proteinPer100g * (entry.grams / 100),
              );
              return (
                <li key={entry.id} className="list-row compact-mobile">
                  {kindIcon(entry.type)}
                  <div className="list-main">
                    <div className="list-title">{entry.product.name}</div>
                    <div className="list-meta">{Math.round(entry.grams)} g</div>
                  </div>
                  <div className="list-macros">
                    <span className="macro cal">
                      <strong>{calories}</strong>
                      <small>kcal</small>
                    </span>
                    <span className="macro pro">
                      <strong>{protein}</strong>
                      <small>g protein</small>
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
