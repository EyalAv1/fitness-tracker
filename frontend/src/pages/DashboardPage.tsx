import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { logsApi, SYNCED_EVENT } from "../api";
import { useAuth } from "../AuthContext";
import {
  addDays,
  currentSlot,
  MEAL_SLOTS,
  MealSlot,
  slotOfEntry,
  todayLocal,
} from "../date";
import { useI18n } from "../i18n";
import { useSwipe } from "../hooks/useSwipe";
import { useUndoableDelete } from "../hooks/useUndoableDelete";
import { computeStreak, suggestNextFoods } from "../stats";
import {
  DashboardResponse,
  LogEntry,
  ProgressResponse,
  RecentFood,
  RecentFoodsResponse,
} from "../types";
import DayNav from "../components/DayNav";
import EditEntrySheet from "../components/EditEntrySheet";
import {
  IconBarcode,
  IconBolt,
  IconBowl,
  IconCopy,
  IconDumbbell,
  IconFlame,
  IconLeaf,
  IconMoon,
  IconPlus,
  IconSparkle,
  IconTrophy,
} from "../components/Icons";
import { PageLoading, ProgressRings, Toast, ToastAction } from "../components/ui";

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

function entryMacros(entry: LogEntry) {
  return {
    calories: Math.round(
      entry.calories ?? (entry.product.caloriesPer100g * entry.grams) / 100,
    ),
    protein: Math.round(
      entry.protein ?? (entry.product.proteinPer100g * entry.grams) / 100,
    ),
  };
}

function foodRef(food: { kind: RecentFood["kind"]; id: string }) {
  return food.kind === "meal"
    ? { mealId: food.id }
    : food.kind === "barcodeProduct"
      ? { barcodeProductId: food.id }
      : { ingredientId: food.id };
}

function entryRef(entry: LogEntry) {
  const kind = (entry.type || "ingredient") as RecentFood["kind"];
  return foodRef({ kind, id: entry.product.id });
}

function Confetti() {
  const colors = ["var(--cal)", "var(--pro)", "#ffffff", "var(--success)"];
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: 26 }, (_, i) => (
        <i
          key={i}
          style={{
            insetInlineStart: `${(i * 37) % 100}%`,
            background: colors[i % colors.length],
            animationDelay: `${(i % 7) * 0.08}s`,
          }}
        />
      ))}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { t, foodName, formatDate, dir } = useI18n();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const today = todayLocal();
  const date = params.get("date") || today;
  const isToday = date === today;

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [yesterday, setYesterday] = useState<DashboardResponse | null>(null);
  const [recentFoods, setRecentFoods] = useState<RecentFood[]>([]);
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<LogEntry | null>(null);
  const [toast, setToast] = useState<{ message: string; action?: ToastAction | null }>({
    message: "",
  });
  const [burst, setBurst] = useState(false);

  const notify = useCallback(
    (message: string, action?: ToastAction | null) => setToast({ message, action }),
    [],
  );
  const clearToast = useCallback(() => setToast({ message: "" }), []);

  const setDate = useCallback(
    (next: string) => {
      setParams(next === todayLocal() ? {} : { date: next }, { replace: true });
    },
    [setParams],
  );

  const loadDay = useCallback(async () => {
    const [day, previous] = await Promise.all([
      logsApi.getDashboard(date),
      logsApi.getDashboard(addDays(date, -1)),
    ]);
    setDashboard(day as DashboardResponse);
    setYesterday(previous as DashboardResponse);
  }, [date]);

  const loadExtras = useCallback(async () => {
    const [recent, history] = await Promise.all([
      logsApi.getRecentFoods(20).catch(() => null),
      logsApi.getProgress(addDays(todayLocal(), -120), todayLocal()).catch(() => null),
    ]);
    if (recent) {
      const data = recent as RecentFoodsResponse;
      setRecentFoods([...data.frequent, ...data.recent]);
    }
    if (history) setProgress(history as ProgressResponse);
  }, []);

  const refresh = useCallback(async () => {
    await Promise.all([loadDay(), loadExtras()]);
  }, [loadDay, loadExtras]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    loadDay()
      .catch((err: any) => !cancelled && setError(err.message || t("today.loadFailed")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [loadDay, t]);

  useEffect(() => {
    loadExtras();
  }, [loadExtras]);

  // Offline logs that just synced
  useEffect(() => {
    const onSynced = () => {
      refresh();
    };
    window.addEventListener(SYNCED_EVENT, onSynced);
    return () => window.removeEventListener(SYNCED_EVENT, onSynced);
  }, [refresh]);

  const { hidden, remove, undo } = useUndoableDelete(
    (id) => logsApi.deleteEntry(id),
    () => refresh(),
    () => notify(t("entry.deleteFailed")),
  );

  const swipe = useSwipe(
    () => setDate(addDays(date, -1)),
    () => setDate(addDays(date, 1)),
    dir === "rtl",
  );

  const entries = useMemo(
    () => (dashboard?.entries || []).filter((entry) => !hidden.has(entry.id)),
    [dashboard, hidden],
  );

  const totals = useMemo(
    () =>
      entries.reduce(
        (acc, entry) => {
          const m = entryMacros(entry);
          return { calories: acc.calories + m.calories, protein: acc.protein + m.protein };
        },
        { calories: 0, protein: 0 },
      ),
    [entries],
  );

  const streak = useMemo(
    () => (progress ? computeStreak(progress.days, today) : 0),
    [progress, today],
  );

  const goals = dashboard?.goals;
  const calorieGoal = goals?.calorieGoal || 0;
  const proteinGoal = goals?.proteinGoal || 0;
  const calPct = calorieGoal ? Math.round((totals.calories / calorieGoal) * 100) : 0;
  const proPct = proteinGoal ? Math.round((totals.protein / proteinGoal) * 100) : 0;
  const caloriesLeft = calorieGoal - totals.calories;
  const proteinLeft = Math.max(0, proteinGoal - totals.protein);
  const ringsClosed =
    proteinGoal > 0 &&
    totals.protein >= proteinGoal &&
    calorieGoal > 0 &&
    totals.calories >= calorieGoal * 0.9 &&
    totals.calories <= calorieGoal * 1.1;

  // Celebrate once per day with a burst; keep the banner afterwards.
  useEffect(() => {
    if (!ringsClosed || !isToday) return;
    const key = "ft_celebrated";
    try {
      if (localStorage.getItem(key) !== today) {
        localStorage.setItem(key, today);
        setBurst(true);
        navigator.vibrate?.([30, 40, 30]);
      }
    } catch {
      setBurst(true);
    }
  }, [ringsClosed, isToday, today]);

  const suggestions = useMemo(
    () =>
      isToday
        ? suggestNextFoods(recentFoods, Math.max(0, caloriesLeft), proteinLeft)
        : [],
    [isToday, recentFoods, caloriesLeft, proteinLeft],
  );

  const groupBySlot = (list: LogEntry[]) => {
    const groups: Record<MealSlot, LogEntry[]> = {
      BREAKFAST: [],
      LUNCH: [],
      DINNER: [],
      SNACK: [],
    };
    list.forEach((entry) => groups[slotOfEntry(entry)].push(entry));
    return groups;
  };
  const bySlot = useMemo(() => groupBySlot(entries), [entries]);
  const yesterdayBySlot = useMemo(
    () => groupBySlot(yesterday?.entries || []),
    [yesterday],
  );

  const toggleWorkout = async () => {
    if (!dashboard) return;
    await logsApi.toggleWorkout({ date, isWorkoutDay: !dashboard.isWorkoutDay });
    await loadDay();
  };

  const copyFromYesterday = async (slot?: MealSlot) => {
    const source = slot ? yesterdayBySlot[slot] : yesterday?.entries || [];
    const result = (await logsApi.copyEntries({
      fromDate: addDays(date, -1),
      toDate: date,
      entryIds: source.map((entry) => entry.id),
      ...(slot ? { mealSlot: slot } : {}),
    })) as { copied: number };
    notify(t("slot.copied", { n: result.copied }));
    await refresh();
  };

  const deleteEntry = (entry: LogEntry) => {
    setEditing(null);
    remove(entry.id);
    notify(t("entry.deleted", { name: foodName(entry.product) }), {
      label: t("common.undo"),
      onClick: () => undo(entry.id),
    });
  };

  const logSuggestion = async (food: RecentFood, grams: number) => {
    const result: any = await logsApi.addEntry({
      date,
      grams,
      mealSlot: currentSlot(),
      ...foodRef(food),
    });
    notify(result?.queued ? t("offline.queued") : t("next.logged", { name: foodName(food) }));
    await refresh();
  };

  if (loading && !dashboard) return <PageLoading label={t("common.loading")} />;
  if (error && !dashboard)
    return (
      <div className="page-shell">
        <div className="form-error">{error}</div>
      </div>
    );
  if (!dashboard) return null;

  const hour = new Date().getHours();
  const greeting =
    hour < 12
      ? t("today.greeting.morning")
      : hour < 18
        ? t("today.greeting.afternoon")
        : t("today.greeting.evening");
  const firstName = (user?.name || "").split(" ")[0];
  const heading = isToday
    ? `${greeting}${firstName ? `, ${firstName}` : ""}`
    : date < today
      ? t("today.pastDay")
      : t("today.futureDay");

  const motivation =
    calPct >= 90 && proPct >= 100
      ? { icon: IconTrophy, text: t("motivation.both") }
      : proPct >= 100
        ? { icon: IconTrophy, text: t("motivation.protein") }
        : totals.calories === 0
          ? { icon: IconBolt, text: t("motivation.start") }
          : proPct >= 75
            ? { icon: IconFlame, text: t("motivation.almost", { n: proteinLeft }) }
            : proPct >= 40
              ? { icon: IconFlame, text: t("motivation.pace") }
              : { icon: IconBolt, text: t("motivation.keep") };
  const MotivationIcon = motivation.icon;

  return (
    <div className="page-shell" {...swipe}>
      <div className="page-header">
        <div>
          <h1>{heading}</h1>
          <p>{formatDate(date, { weekday: "long", month: "long", day: "numeric" })}</p>
        </div>
        <DayNav date={date} onChange={setDate} />
      </div>

      {ringsClosed && isToday ? (
        <section className="card celebrate" aria-live="polite">
          {burst ? <Confetti /> : null}
          <IconTrophy className="trophy" />
          <div>
            <h3>{t("celebrate.title")}</h3>
            <p>{t("celebrate.body", { n: Math.max(streak, 1) })}</p>
          </div>
        </section>
      ) : null}

      <section className="card hero-card" aria-label={t("nav.today")}>
        <ProgressRings
          rings={[
            { value: totals.calories, goal: calorieGoal, color: "var(--cal)" },
            { value: totals.protein, goal: proteinGoal, color: "var(--pro)" },
          ]}
        >
          <strong>{Math.abs(caloriesLeft)}</strong>
          <span>{caloriesLeft >= 0 ? t("today.kcalLeft") : t("today.kcalOver")}</span>
        </ProgressRings>

        <div className="goal-stats">
          <div className="row" style={{ gap: 8 }}>
            <button
              className="day-toggle"
              type="button"
              aria-pressed={dashboard.isWorkoutDay}
              onClick={toggleWorkout}
              title={t("today.workoutHint")}
            >
              <span className="knob">
                {dashboard.isWorkoutDay ? <IconDumbbell /> : <IconMoon />}
              </span>
              {dashboard.isWorkoutDay ? t("today.workoutDay") : t("today.restDay")}
            </button>
            {goals?.source === "adaptive" ? (
              <span className="pill pill-pro">
                <IconSparkle />
                {t("today.adaptiveBadge")}
              </span>
            ) : null}
            {streak > 0 ? (
              <span className="pill pill-cal">
                <IconFlame />
                {streak}
              </span>
            ) : null}
          </div>

          <div className="goal-stat">
            <div className="goal-stat-head">
              <span className="goal-stat-label text-cal">{t("common.calories")}</span>
              <span className="goal-stat-value">
                {totals.calories}
                <small>
                  {" "}
                  / {calorieGoal} {t("common.kcal")}
                </small>
              </span>
            </div>
            <div className="progress-bar cal">
              <div style={{ width: `${Math.min(100, calPct)}%` }} />
            </div>
            <span className="goal-stat-foot">
              {calPct > 100
                ? t("today.overGoal", { n: totals.calories - calorieGoal })
                : t("today.ofGoal", { pct: calPct })}
            </span>
          </div>

          <div className="goal-stat">
            <div className="goal-stat-head">
              <span className="goal-stat-label text-pro">{t("common.protein")}</span>
              <span className="goal-stat-value">
                {totals.protein}
                <small>
                  {" "}
                  / {proteinGoal} {t("common.g")}
                </small>
              </span>
            </div>
            <div className="progress-bar">
              <div style={{ width: `${Math.min(100, proPct)}%` }} />
            </div>
            <span className="goal-stat-foot">
              {proteinLeft > 0
                ? t("today.toGo", { n: proteinLeft })
                : t("today.goalReached")}
            </span>
          </div>

          <div className="motivation">
            <MotivationIcon />
            {motivation.text}
          </div>
        </div>
      </section>

      {isToday && proteinLeft > 0 ? (
        <section className="card">
          <div className="card-header">
            <div>
              <h2>{t("next.title")}</h2>
              <div className="text-muted">
                {t("next.left", { kcal: Math.max(0, caloriesLeft), protein: proteinLeft })}
              </div>
            </div>
            <IconSparkle width={22} height={22} style={{ color: "var(--pro)" }} />
          </div>
          {suggestions.length ? (
            <div className="suggestion-list">
              {suggestions.map(({ food, grams, calories, protein }) => (
                <div className="suggestion" key={food.key}>
                  <div className="suggestion-name">{foodName(food)}</div>
                  <div className="text-muted" style={{ fontSize: "0.85rem" }}>
                    {grams} {t("common.g")}
                  </div>
                  <div className="suggestion-foot">
                    <div className="list-macros">
                      <span className="macro cal">
                        <strong>{calories}</strong>
                        <small>{t("common.kcal")}</small>
                      </span>
                      <span className="macro pro">
                        <strong>{protein}</strong>
                        <small>{t("common.gProtein")}</small>
                      </span>
                    </div>
                    <button
                      type="button"
                      className="button button-sm"
                      onClick={() => logSuggestion(food, grams)}
                    >
                      <IconPlus />
                      {t("next.log")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted" style={{ margin: 0 }}>
              {t("next.empty")}
            </p>
          )}
        </section>
      ) : null}

      <section className="card">
        {entries.length === 0 ? (
          <div className="empty-state">
            <IconBowl />
            <h3 style={{ margin: 0 }}>{t("day.emptyTitle")}</h3>
            <p>{t("day.emptyBody")}</p>
            <div className="form-actions" style={{ justifyContent: "center" }}>
              <button
                className="button"
                type="button"
                onClick={() => navigate(`/food?date=${date}&slot=${currentSlot()}`)}
              >
                <IconPlus />
                {t("nav.log")}
              </button>
              {(yesterday?.entries.length || 0) > 0 ? (
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => copyFromYesterday()}
                >
                  <IconCopy />
                  {t("day.copyYesterday")}
                </button>
              ) : null}
            </div>
          </div>
        ) : (
          MEAL_SLOTS.map((slot) => {
            const items = bySlot[slot];
            const slotTotals = items.reduce(
              (acc, entry) => {
                const m = entryMacros(entry);
                return { calories: acc.calories + m.calories, protein: acc.protein + m.protein };
              },
              { calories: 0, protein: 0 },
            );
            const slotName = t(`slot.${slot}`);
            return (
              <div className="meal-section" key={slot}>
                <div className="meal-section-head">
                  <h3>{slotName}</h3>
                  {items.length ? (
                    <span className="totals">
                      <span className="text-cal">
                        {slotTotals.calories} {t("common.kcal")}
                      </span>
                      {" · "}
                      <span className="text-pro">
                        {slotTotals.protein} {t("common.g")}
                      </span>
                    </span>
                  ) : (
                    <span className="totals" />
                  )}
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={t("slot.add", { slot: slotName })}
                    onClick={() => navigate(`/food?date=${date}&slot=${slot}`)}
                  >
                    <IconPlus />
                  </button>
                </div>
                {items.length ? (
                  <ul className="list">
                    {items.map((entry) => {
                      const macros = entryMacros(entry);
                      return (
                        <li key={entry.id}>
                          <button
                            type="button"
                            className="list-row list-row-button compact-mobile"
                            onClick={() => setEditing(entry)}
                          >
                            {kindIcon(entry.type)}
                            <div className="list-main">
                              <div className="list-title">{foodName(entry.product)}</div>
                              <div className="list-meta">
                                {Math.round(entry.grams)} {t("common.g")}
                              </div>
                            </div>
                            <div className="list-macros">
                              <span className="macro cal">
                                <strong>{macros.calories}</strong>
                                <small>{t("common.kcal")}</small>
                              </span>
                              <span className="macro pro">
                                <strong>{macros.protein}</strong>
                                <small>{t("common.gProtein")}</small>
                              </span>
                            </div>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <div className="meal-section-empty">
                    <span>{t("slot.empty")}</span>
                    {yesterdayBySlot[slot].length ? (
                      <button
                        type="button"
                        className="button button-ghost button-sm"
                        onClick={() => copyFromYesterday(slot)}
                      >
                        <IconCopy />
                        {t("slot.copyYesterday", { slot: slotName })}
                      </button>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      {editing ? (
        <EditEntrySheet
          entry={editing}
          onClose={() => setEditing(null)}
          onSave={async ({ grams, mealSlot }) => {
            await logsApi.updateEntry(editing.id, { grams, mealSlot });
            setEditing(null);
            notify(t("entry.saved"));
            await refresh();
          }}
          onLogAgain={async () => {
            await logsApi.addEntry({
              date,
              grams: editing.grams,
              mealSlot: currentSlot(),
              ...entryRef(editing),
            });
            setEditing(null);
            notify(t("entry.loggedAgain"));
            await refresh();
          }}
          onDelete={() => deleteEntry(editing)}
        />
      ) : null}

      <Toast message={toast.message} action={toast.action} onDone={clearToast} />
    </div>
  );
}
