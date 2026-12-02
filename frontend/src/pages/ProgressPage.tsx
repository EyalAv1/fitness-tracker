import { useCallback, useEffect, useMemo, useState } from "react";
import { logsApi, userApi, weightsApi } from "../api";
import { useAuth } from "../AuthContext";
import { addDays, todayLocal, weekdayOf } from "../date";
import { useI18n } from "../i18n";
import { bestStreak, computeStreak } from "../stats";
import { ProgressResponse, WeightEntry, WeightInsights } from "../types";
import { GoalBarChart, LineChart } from "../components/charts";
import { IconFlame, IconScale, IconSparkle, IconTrash, IconTrophy } from "../components/Icons";
import { PageLoading, Toast } from "../components/ui";

type Day = ProgressResponse["days"][number];

export default function ProgressPage() {
  const { t, formatDate } = useI18n();
  const { user, refreshUser } = useAuth();
  const today = todayLocal();
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [insights, setInsights] = useState<WeightInsights | null>(null);
  const [weightInput, setWeightInput] = useState<string>("");
  const [weightDate, setWeightDate] = useState(today);
  const [range, setRange] = useState<7 | 14 | 30>(14);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const clearMessage = useCallback(() => setMessage(""), []);

  const load = useCallback(async () => {
    const [history, weightList, weightInsights] = await Promise.all([
      logsApi.getProgress(addDays(today, -120), today),
      weightsApi.list(180).catch(() => []),
      weightsApi.insights().catch(() => null),
    ]);
    setProgress(history as ProgressResponse);
    setWeights(weightList as WeightEntry[]);
    setInsights(weightInsights as WeightInsights | null);
  }, [today]);

  useEffect(() => {
    load().catch((err: any) => setMessage(err.message || t("today.loadFailed")));
  }, [load, t]);

  useEffect(() => {
    if (!weightInput && user?.weightKg) setWeightInput(String(user.weightKg));
  }, [user, weightInput]);

  const byDate = useMemo(
    () => new Map((progress?.days || []).map((day) => [day.date, day])),
    [progress],
  );

  const stats = useMemo(() => {
    const days = progress?.days || [];
    const last30 = days.filter((day) => day.date > addDays(today, -30));
    const loggedRecent = days.filter((day) => day.logged && day.date > addDays(today, -14));
    const avg = (key: "caloriesEaten" | "proteinEaten") =>
      loggedRecent.length
        ? Math.round(loggedRecent.reduce((sum, day) => sum + day[key], 0) / loggedRecent.length)
        : 0;
    return {
      streak: computeStreak(days, today),
      best: bestStreak(days),
      ringsClosed30: last30.filter((day) => day.ringsClosed).length,
      avgCalories: avg("caloriesEaten"),
      avgProtein: avg("proteinEaten"),
    };
  }, [progress, today]);

  // Last N days, oldest first; days without a log show as empty bars.
  const chartDays = useMemo(() => {
    return Array.from({ length: range }, (_, i) => {
      const date = addDays(today, i - range + 1);
      const day = byDate.get(date);
      return { date, day };
    });
  }, [byDate, range, today]);

  // Consistency grid: 5 full weeks ending this week (Sunday-first, like Israel).
  const gridWeeks = useMemo(() => {
    const end = addDays(today, 6 - weekdayOf(today));
    const start = addDays(end, -34);
    return Array.from({ length: 5 }, (_, w) =>
      Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)),
    );
  }, [today]);

  const cellState = (date: string) => {
    if (date > today) return "future";
    const day = byDate.get(date);
    if (!day || !day.logged) return "empty";
    if (day.ringsClosed) return "closed";
    if (day.proteinHit) return "protein";
    return "logged";
  };

  const saveWeight = async (event: React.FormEvent) => {
    event.preventDefault();
    const weightKg = Number(weightInput);
    if (!Number.isFinite(weightKg) || weightKg <= 0) return;
    setSaving(true);
    try {
      await weightsApi.save({ date: weightDate, weightKg });
      setMessage(t("progress.weightSaved"));
      await Promise.all([load(), refreshUser()]);
    } catch (err: any) {
      setMessage(err.message || t("food.error.generic"));
    } finally {
      setSaving(false);
    }
  };

  const deleteWeight = async (id: string) => {
    try {
      await weightsApi.remove(id);
      await Promise.all([load(), refreshUser()]);
    } catch (err: any) {
      setMessage(err.message || t("food.error.generic"));
    }
  };

  const toggleAdaptive = async () => {
    try {
      await userApi.updateProfile({ adaptiveGoals: !user?.adaptiveGoals });
      await refreshUser();
      await load();
      setMessage(
        !user?.adaptiveGoals ? t("progress.adaptiveOn") : t("progress.adaptiveOff"),
      );
    } catch (err: any) {
      setMessage(err.message || t("food.error.generic"));
    }
  };

  if (!progress) return <PageLoading label={t("common.loading")} />;

  const shortDay = (date: string) =>
    range <= 7
      ? formatDate(date, { weekday: "short" })
      : formatDate(date, { day: "numeric" });
  const longDay = (date: string) => formatDate(date, { weekday: "long", day: "numeric", month: "short" });

  const weightPoints = weights.map((w) => ({
    key: w.id,
    x: new Date(`${w.date}T12:00:00Z`).getTime(),
    value: w.weightKg,
    label: formatDate(w.date, { day: "numeric", month: "short" }),
  }));

  const firstWeight = weights[0]?.weightKg;
  const lastWeight = weights[weights.length - 1]?.weightKg;

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>{t("nav.progress")}</h1>
          <p>{t("progress.subtitle")}</p>
        </div>
      </div>

      <section className="stat-tiles">
        <div className="stat-tile">
          <IconFlame className="text-cal" />
          <strong className="num">{stats.streak}</strong>
          <span>{t("progress.streak")}</span>
        </div>
        <div className="stat-tile">
          <IconTrophy className="text-cal" />
          <strong className="num">{stats.best}</strong>
          <span>{t("progress.bestStreak")}</span>
        </div>
        <div className="stat-tile">
          <IconSparkle className="text-pro" />
          <strong className="num">{stats.ringsClosed30}</strong>
          <span>{t("progress.ringsClosed30")}</span>
        </div>
        <div className="stat-tile">
          <span className="stat-pair">
            <strong className="num text-cal">{stats.avgCalories}</strong>
            <strong className="num text-pro">{stats.avgProtein}</strong>
          </span>
          <span>{t("progress.avg14")}</span>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <h2>{t("progress.consistency")}</h2>
        </div>
        <div className="consistency" dir="ltr">
          <div className="consistency-row consistency-head">
            {gridWeeks[0].map((date) => (
              <span key={date}>{formatDate(date, { weekday: "narrow" })}</span>
            ))}
          </div>
          {gridWeeks.map((week) => (
            <div className="consistency-row" key={week[0]}>
              {week.map((date) => {
                const state = cellState(date);
                const day = byDate.get(date);
                return (
                  <span
                    key={date}
                    className={`consistency-cell ${state}${date === today ? " today" : ""}`}
                    title={`${longDay(date)}${day?.logged ? ` · ${day.caloriesEaten} ${t("common.kcal")} · ${day.proteinEaten} ${t("common.g")}` : ""}`}
                    aria-label={`${longDay(date)}: ${t(`progress.cell.${state}`)}`}
                    role="img"
                  />
                );
              })}
            </div>
          ))}
        </div>
        <div className="consistency-legend">
          {(["logged", "protein", "closed"] as const).map((state) => (
            <span key={state}>
              <i className={`consistency-cell ${state}`} />
              {t(`progress.cell.${state}`)}
            </span>
          ))}
        </div>
      </section>

      <div className="card-header" style={{ marginTop: 8 }}>
        <h2>{t("progress.trends")}</h2>
        <div className="segmented" role="group" aria-label={t("progress.range")}>
          {([7, 14, 30] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={range === option}
              onClick={() => setRange(option)}
            >
              {t("progress.days", { n: option })}
            </button>
          ))}
        </div>
      </div>
      <div className="grid-col-2">
        <section className="card">
          <h3>{t("common.calories")}</h3>
          <GoalBarChart
            ariaLabel={t("progress.caloriesChart")}
            color="var(--cal)"
            unit={t("common.kcal")}
            formatLabel={(d) => longDay(d.key)}
            data={chartDays.map(({ date, day }) => ({
              key: date,
              label: shortDay(date),
              value: day?.caloriesEaten || 0,
              goal: day?.calorieGoal,
            }))}
          />
        </section>
        <section className="card">
          <h3>{t("common.protein")}</h3>
          <GoalBarChart
            ariaLabel={t("progress.proteinChart")}
            color="var(--pro)"
            unit={t("common.g")}
            formatLabel={(d) => longDay(d.key)}
            data={chartDays.map(({ date, day }) => ({
              key: date,
              label: shortDay(date),
              value: day?.proteinEaten || 0,
              goal: day?.proteinGoal,
            }))}
          />
        </section>
      </div>
      <p className="field-hint" style={{ marginTop: -8, marginBottom: 20 }}>
        {t("progress.chartHint")}
      </p>

      <section className="card">
        <div className="card-header">
          <h2>{t("progress.weight")}</h2>
          {firstWeight !== undefined && lastWeight !== undefined && weights.length > 1 ? (
            <span className="pill">
              {lastWeight - firstWeight > 0 ? "+" : ""}
              {(lastWeight - firstWeight).toFixed(1)} {t("progress.kg")}
            </span>
          ) : null}
        </div>
        <form className="weight-form" onSubmit={saveWeight}>
          <label>
            {t("progress.weighIn")}
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              min="25"
              max="400"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
            />
          </label>
          <label>
            {t("progress.date")}
            <input
              type="date"
              value={weightDate}
              max={today}
              onChange={(e) => setWeightDate(e.target.value)}
            />
          </label>
          <button className="button" type="submit" disabled={saving}>
            <IconScale />
            {saving ? t("common.saving") : t("progress.saveWeight")}
          </button>
        </form>
        {weightPoints.length ? (
          <>
            <LineChart
              ariaLabel={t("progress.weightChart")}
              points={weightPoints}
              color="var(--text)"
              unit={t("progress.kg")}
            />
            <details className="disclosure">
              <summary>{t("progress.allWeighIns", { n: weights.length })}</summary>
              <ul className="list" style={{ marginTop: 8 }}>
                {[...weights].reverse().map((w) => (
                  <li key={w.id} className="list-row compact-mobile" style={{ gridTemplateColumns: "minmax(0,1fr) auto auto" }}>
                    <span>{longDay(w.date)}</span>
                    <strong className="num">
                      {w.weightKg.toFixed(1)} {t("progress.kg")}
                    </strong>
                    <button
                      type="button"
                      className="icon-button danger"
                      aria-label={t("common.delete")}
                      onClick={() => deleteWeight(w.id)}
                    >
                      <IconTrash />
                    </button>
                  </li>
                ))}
              </ul>
            </details>
          </>
        ) : (
          <p className="text-muted" style={{ margin: "12px 0 0" }}>
            {t("progress.noWeights")}
          </p>
        )}
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2>{t("progress.adaptiveTitle")}</h2>
            <div className="text-muted">{t("progress.adaptiveIntro")}</div>
          </div>
          <IconSparkle width={22} height={22} style={{ color: "var(--pro)" }} />
        </div>
        {insights ? (
          insights.ready ? (
            <div className="stack">
              <div className="macro-banner">
                <div>
                  <small>{t("progress.measuredBurn")}</small>
                  <strong className="num">{insights.adaptiveTdee}</strong>
                </div>
                <div>
                  <small>{t("progress.formulaBurn")}</small>
                  <strong className="num text-muted">{insights.formulaTdee}</strong>
                </div>
              </div>
              <p className="text-muted" style={{ margin: 0 }}>
                {t("progress.adaptiveExplain", {
                  intake: insights.averageIntake,
                  change:
                    (insights.weightChangeKgPerWeek > 0 ? "+" : "") +
                    insights.weightChangeKgPerWeek.toFixed(2),
                })}
              </p>
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={!!user?.adaptiveGoals}
                  onChange={toggleAdaptive}
                  disabled={!user?.autoCalculate}
                />
                {t("progress.useAdaptive")}
              </label>
              {!user?.autoCalculate ? (
                <p className="field-hint" style={{ margin: 0 }}>
                  {t("progress.adaptiveNeedsAuto")}
                </p>
              ) : null}
            </div>
          ) : (
            <div className="stack">
              <p className="text-muted" style={{ margin: 0 }}>
                {t("progress.adaptiveNotReady")}
              </p>
              <div className="readiness">
                <div>
                  <span>{t("progress.req.logged", { n: insights.requirements.loggedDays })}</span>
                  <div className="progress-bar cal">
                    <div
                      style={{
                        width: `${Math.min(100, (insights.loggedDays / insights.requirements.loggedDays) * 100)}%`,
                      }}
                    />
                  </div>
                  <small>
                    {insights.loggedDays} / {insights.requirements.loggedDays}
                  </small>
                </div>
                <div>
                  <span>{t("progress.req.weighIns", { n: insights.requirements.weighInSpanDays })}</span>
                  <div className="progress-bar">
                    <div
                      style={{
                        width: `${Math.min(100, (insights.weighInSpanDays / insights.requirements.weighInSpanDays) * 100)}%`,
                      }}
                    />
                  </div>
                  <small>
                    {insights.weighInSpanDays} / {insights.requirements.weighInSpanDays}
                  </small>
                </div>
              </div>
            </div>
          )
        ) : null}
      </section>

      <Toast message={message} onDone={clearMessage} />
    </div>
  );
}
