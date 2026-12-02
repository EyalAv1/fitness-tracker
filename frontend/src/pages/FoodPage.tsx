import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ApiError, foodsApi, logsApi, mealsApi, productsApi, SYNCED_EVENT } from "../api";
import BarcodeScannerModal from "../components/BarcodeScannerModal";
import { currentSlot, MEAL_SLOTS, MealSlot, todayLocal } from "../date";
import { useI18n } from "../i18n";
import { useMealBuilder } from "../hooks/useMealBuilder";
import { DashboardResponse, RecentFood, RecentFoodsResponse } from "../types";
import DayNav from "../components/DayNav";
import AiLogPanel from "../components/food/AiLogPanel";
import BarcodeCreator, {
  BarcodeProductDraft,
  emptyBarcodeProduct,
} from "../components/food/BarcodeCreator";
import FoodSheet, { LogAmount } from "../components/food/FoodSheet";
import MealBuilder from "../components/food/MealBuilder";
import { FoodResult } from "../components/food/types";
import {
  IconBarcode,
  IconBowl,
  IconCamera,
  IconChevron,
  IconClock,
  IconLeaf,
  IconPlus,
  IconSearch,
  IconSparkle,
  IconStar,
} from "../components/Icons";
import { Toast, ToastAction } from "../components/ui";

type Mode = "search" | "scan" | "meals" | "ai";
type Filter = "everything" | "whole-ingredients";

const MODES: Mode[] = ["search", "scan", "meals", "ai"];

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

function toFoodResult(food: RecentFood): FoodResult {
  return { ...food, lastGrams: food.lastGrams };
}

export default function FoodPage() {
  const { t, foodName } = useI18n();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const date = params.get("date") || todayLocal();
  const slotParam = params.get("slot") as MealSlot | null;
  const slot: MealSlot =
    slotParam && (MEAL_SLOTS as readonly string[]).includes(slotParam) ? slotParam : currentSlot();
  const modeParam = params.get("mode") as Mode | null;
  const mode: Mode = modeParam && MODES.includes(modeParam) ? modeParam : "search";

  const updateParams = useCallback(
    (changes: Record<string, string | null>) => {
      const next = new URLSearchParams(params);
      Object.entries(changes).forEach(([key, value]) =>
        value === null ? next.delete(key) : next.set(key, value),
      );
      setParams(next, { replace: true });
    },
    [params, setParams],
  );

  const [searchInput, setSearchInput] = useState("");
  const [filter, setFilter] = useState<Filter>("everything");
  const [results, setResults] = useState<FoodResult[] | null>(null);
  const [recent, setRecent] = useState<RecentFoodsResponse>({ recent: [], frequent: [] });
  const [meals, setMeals] = useState<FoodResult[]>([]);
  const [selected, setSelected] = useState<FoodResult | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [manualBarcode, setManualBarcode] = useState("");
  const [barcodeDraft, setBarcodeDraft] = useState<BarcodeProductDraft | null>(null);
  const [dayTotals, setDayTotals] = useState({ calories: 0, protein: 0 });
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; action?: ToastAction | null }>({
    message: "",
  });

  const notify = useCallback(
    (message: string, action?: ToastAction | null) => setToast({ message, action }),
    [],
  );
  const clearToast = useCallback(() => setToast({ message: "" }), []);

  const loadRecent = useCallback(async () => {
    try {
      setRecent((await logsApi.getRecentFoods(12)) as RecentFoodsResponse);
    } catch {
      // Suggestions are optional
    }
  }, []);

  const loadMeals = useCallback(async () => {
    try {
      setMeals((await foodsApi.listUnifiedFoods("", "my-meals")) || []);
    } catch {
      setMeals([]);
    }
  }, []);

  const loadDayTotals = useCallback(async () => {
    try {
      const day = (await logsApi.getDashboard(date)) as DashboardResponse;
      setDayTotals({
        calories: day.totals.caloriesEaten,
        protein: day.totals.proteinEaten,
      });
    } catch {
      // Summary is optional
    }
  }, [date]);

  useEffect(() => {
    loadRecent();
    loadMeals();
  }, [loadRecent, loadMeals]);

  useEffect(() => {
    loadDayTotals();
    window.addEventListener(SYNCED_EVENT, loadDayTotals);
    return () => window.removeEventListener(SYNCED_EVENT, loadDayTotals);
  }, [loadDayTotals]);

  const builder = useMealBuilder(notify, loadMeals);

  // /food?scan=1 (from the nav) opens the scanner straight away
  useEffect(() => {
    if (params.get("scan") === "1") {
      setScannerOpen(true);
      updateParams({ scan: null, mode: "scan" });
    }
  }, [params, updateParams]);

  const slotLabel = t(`slot.${slot}`);

  const runSearch = async (query = searchInput, activeFilter = filter) => {
    if (!query.trim()) {
      setResults(null);
      return;
    }
    setBusy(true);
    try {
      const found: FoodResult[] = (await foodsApi.listUnifiedFoods(query, activeFilter)) || [];
      setResults(found);
      if (/^\d{6,}$/.test(query.trim()) && found.length === 0) {
        openBarcodeCreator(query.trim());
      }
    } catch (err: any) {
      notify(err.message || t("food.error.search"));
    } finally {
      setBusy(false);
    }
  };

  const openBarcodeCreator = (barcode: string) => {
    setScannerOpen(false);
    setSelected(null);
    setBarcodeDraft({ ...emptyBarcodeProduct, barcode });
    updateParams({ mode: "scan" });
    notify(t("food.barcode.notFound"));
  };

  const lookupBarcode = async (barcode: string) => {
    setBusy(true);
    try {
      const product = await productsApi.scanBarcode(barcode);
      setBarcodeDraft(null);
      setScannerOpen(false);
      setSelected(product);
    } catch (err: any) {
      if (err instanceof ApiError && err.status === 404) openBarcodeCreator(barcode);
      else notify(err.message || t("food.error.generic"));
    } finally {
      setBusy(false);
    }
  };

  const createBarcodeProduct = async () => {
    if (!barcodeDraft) return;
    if (!barcodeDraft.name.trim()) return notify(t("food.error.productName"));
    setBusy(true);
    try {
      const created = await foodsApi.createBarcodeProduct(barcodeDraft);
      setBarcodeDraft(null);
      setSelected(created);
      notify(t("food.barcode.added"));
    } catch (err: any) {
      notify(err.message || t("food.error.generic"));
    } finally {
      setBusy(false);
    }
  };

  const logFood = async (food: FoodResult, amount: LogAmount) => {
    setBusy(true);
    try {
      const ref =
        food.kind === "meal"
          ? { mealId: food.id }
          : food.kind === "barcodeProduct"
            ? { barcodeProductId: food.id, grams: amount.grams }
            : amount.units !== undefined
              ? { ingredientId: food.id, units: amount.units }
              : { ingredientId: food.id, grams: amount.grams };
      const result: any = await logsApi.addEntry({ ...ref, date, mealSlot: slot });
      setSelected(null);
      if (result?.queued) {
        notify(t("offline.queued"));
        return;
      }
      notify(t("food.logged", { name: foodName(food), slot: slotLabel }), {
        label: t("food.viewDay"),
        onClick: () => navigate(date === todayLocal() ? "/dashboard" : `/dashboard?date=${date}`),
      });
      navigator.vibrate?.(15);
      await Promise.all([loadDayTotals(), loadRecent()]);
    } catch (err: any) {
      notify(err.message || t("food.error.generic"));
    } finally {
      setBusy(false);
    }
  };

  const deleteSelected = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      if (selected.kind === "meal") {
        await mealsApi.deleteMeal(selected.id);
        await loadMeals();
        notify(t("food.mealDeleted"));
      } else {
        await foodsApi.deleteIngredient(selected.id);
        notify(t("food.ingredientDeleted"));
      }
      setSelected(null);
      if (searchInput.trim()) await runSearch();
      await loadRecent();
    } catch (err: any) {
      notify(err.message || t("food.error.generic"));
    } finally {
      setBusy(false);
    }
  };

  const recentRows = useMemo(() => {
    const frequentKeys = new Set(recent.frequent.map((food) => food.key));
    return {
      frequent: recent.frequent.slice(0, 8),
      recent: recent.recent.filter((food) => !frequentKeys.has(food.key)).slice(0, 8),
    };
  }, [recent]);

  const foodRow = (food: FoodResult, quickLog?: () => void, meta?: string) => (
    <li
      key={`${food.kind}-${food.id}`}
      className={`list-row-with-action${quickLog ? " has-quick-log" : ""}`}
    >
      <button
        type="button"
        className="list-row list-row-button compact-mobile"
        onClick={() => setSelected(food)}
      >
        {kindIcon(food.kind)}
        <div className="list-main">
          <div className="list-title">{foodName(food)}</div>
          <div className="list-meta">
            {meta ??
              [
                food.kind === "meal"
                  ? t("food.kind.meal")
                  : food.kind === "barcodeProduct"
                    ? t("food.kind.barcode")
                    : t("food.kind.ingredient"),
                food.brand,
              ]
                .filter(Boolean)
                .join(" · ")}
          </div>
        </div>
        {food.kind !== "meal" ? (
          <div className="list-macros">
            <span className="macro cal">
              <strong>{Math.round(food.caloriesPer100g || 0)}</strong>
              <small>{t("food.per100kcal")}</small>
            </span>
            <span className="macro pro">
              <strong>{Math.round(food.proteinPer100g || 0)}</strong>
              <small>{t("food.per100protein")}</small>
            </span>
          </div>
        ) : (
          <IconChevron className="flip-rtl" width={20} height={20} style={{ color: "var(--text-faint)" }} />
        )}
      </button>
      {quickLog ? (
        <button
          type="button"
          className="icon-button quick-log"
          aria-label={t("food.logAgainNamed", { name: foodName(food) })}
          onClick={quickLog}
          disabled={busy}
        >
          <IconPlus />
        </button>
      ) : null}
    </li>
  );

  const recentRow = (food: RecentFood) =>
    foodRow(
      toFoodResult(food),
      () =>
        logFood(toFoodResult(food), food.kind === "meal" ? {} : { grams: Math.round(food.lastGrams) }),
      t("food.lastTime", {
        n: Math.round(food.lastGrams),
        kcal: Math.round((food.caloriesPer100g * food.lastGrams) / 100),
        protein: Math.round((food.proteinPer100g * food.lastGrams) / 100),
      }),
    );

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>{t("nav.log")}</h1>
          <p>{t("food.subtitle")}</p>
        </div>
        <DayNav date={date} onChange={(next) => updateParams({ date: next === todayLocal() ? null : next })} />
      </div>

      {/* Where entries go + how the day looks so far */}
      <section className="card log-context">
        <div>
          <div className="field-label">{t("food.loggingTo")}</div>
          <div className="segmented" role="group" aria-label={t("slot.label")}>
            {MEAL_SLOTS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={slot === option}
                onClick={() => updateParams({ slot: option })}
              >
                {t(`slot.${option}`)}
              </button>
            ))}
          </div>
        </div>
        <Link
          className="day-summary"
          to={date === todayLocal() ? "/dashboard" : `/dashboard?date=${date}`}
        >
          <span className="pill pill-cal">
            {dayTotals.calories} {t("common.kcal")}
          </span>
          <span className="pill pill-pro">
            {dayTotals.protein} {t("common.gProtein")}
          </span>
          <span className="text-muted">{t("food.viewDay")}</span>
        </Link>
      </section>

      <div className="mode-tabs" role="tablist" aria-label={t("nav.log")}>
        {MODES.map((option) => {
          const Icon =
            option === "search"
              ? IconSearch
              : option === "scan"
                ? IconBarcode
                : option === "meals"
                  ? IconBowl
                  : IconSparkle;
          return (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={mode === option}
              onClick={() => updateParams({ mode: option === "search" ? null : option })}
            >
              <Icon />
              {t(`food.mode.${option}`)}
            </button>
          );
        })}
      </div>

      {mode === "search" ? (
        <section className="card">
          <form
            className="stack"
            onSubmit={(event) => {
              event.preventDefault();
              runSearch();
            }}
          >
            <div className="search-bar">
              <IconSearch className="search-icon" />
              <input
                type="search"
                enterKeyHint="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (!e.target.value.trim()) setResults(null);
                }}
                placeholder={t("food.searchPlaceholder")}
                aria-label={t("food.searchPlaceholder")}
                dir="auto"
              />
              <button className="button" type="submit" disabled={busy}>
                <IconSearch />
                <span className="button-label">{t("food.search")}</span>
              </button>
            </div>
            <div className="segmented" role="group" aria-label={t("food.filter")}>
              {(["everything", "whole-ingredients"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={filter === option}
                  onClick={() => {
                    setFilter(option);
                    if (searchInput.trim()) runSearch(searchInput, option);
                  }}
                >
                  {option === "everything" ? t("food.filter.everything") : t("food.filter.ingredients")}
                </button>
              ))}
            </div>
          </form>

          {results !== null ? (
            <div style={{ marginTop: 18 }}>
              <div className="text-muted" style={{ marginBottom: 10 }}>
                {t("food.resultCount", { n: results.length })}
              </div>
              {results.length ? (
                <ul className="list">{results.map((food) => foodRow(food))}</ul>
              ) : (
                <div className="empty-state">
                  <p>{t("food.noResults")}</p>
                  <div className="form-actions" style={{ justifyContent: "center" }}>
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={() => updateParams({ mode: "ai" })}
                    >
                      <IconSparkle />
                      {t("food.tryAi")}
                    </button>
                    <button
                      type="button"
                      className="button button-ghost"
                      onClick={() => updateParams({ mode: "meals" })}
                    >
                      {t("food.builder.createIngredient")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : recentRows.frequent.length || recentRows.recent.length ? (
            <div className="stack" style={{ marginTop: 18 }}>
              {recentRows.frequent.length ? (
                <div>
                  <h4 className="list-heading">
                    <IconStar />
                    {t("food.frequent")}
                  </h4>
                  <ul className="list">{recentRows.frequent.map(recentRow)}</ul>
                </div>
              ) : null}
              {recentRows.recent.length ? (
                <div>
                  <h4 className="list-heading">
                    <IconClock />
                    {t("food.recent")}
                  </h4>
                  <ul className="list">{recentRows.recent.map(recentRow)}</ul>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="empty-state">
              <IconSearch />
              <p>{t("food.searchHint")}</p>
            </div>
          )}
        </section>
      ) : null}

      {mode === "scan" ? (
        <>
          <section className="card stack">
            <button
              className="button button-block scan-hero"
              type="button"
              onClick={() => setScannerOpen(true)}
            >
              <IconCamera />
              {t("food.scan.open")}
            </button>
            <form
              className="search-bar"
              onSubmit={(event) => {
                event.preventDefault();
                if (manualBarcode.trim()) lookupBarcode(manualBarcode.trim());
              }}
            >
              <IconBarcode className="search-icon" />
              <input
                type="text"
                inputMode="numeric"
                value={manualBarcode}
                onChange={(e) => setManualBarcode(e.target.value.replace(/\D/g, ""))}
                placeholder={t("food.scan.manual")}
                aria-label={t("food.scan.manual")}
              />
              <button className="button button-secondary" type="submit" disabled={busy}>
                {t("food.scan.lookup")}
              </button>
            </form>
          </section>
          {barcodeDraft ? (
            <BarcodeCreator
              data={barcodeDraft}
              onChange={setBarcodeDraft}
              onSubmit={createBarcodeProduct}
              onCancel={() => setBarcodeDraft(null)}
              busy={busy}
            />
          ) : null}
        </>
      ) : null}

      {mode === "meals" ? (
        <>
          <section className="card">
            <MealBuilder builder={builder} />
          </section>
          {!builder.open ? (
            <section className="card">
              <h2>{t("food.myMeals")}</h2>
              {meals.length ? (
                <ul className="list">{meals.map((meal) => foodRow(meal, () => logFood(meal, {})))}</ul>
              ) : (
                <div className="empty-state">
                  <IconBowl />
                  <p>{t("food.noMeals")}</p>
                </div>
              )}
            </section>
          ) : null}
        </>
      ) : null}

      {mode === "ai" ? (
        <section className="card">
          <AiLogPanel
            date={date}
            slot={slot}
            slotLabel={slotLabel}
            notify={notify}
            onLogged={() => {
              loadDayTotals();
              loadRecent();
            }}
          />
        </section>
      ) : null}

      {selected ? (
        <FoodSheet
          key={`${selected.kind}-${selected.id}`}
          food={selected}
          date={date}
          slotLabel={slotLabel}
          busy={busy}
          mealBuilderOpen={builder.open}
          notify={notify}
          onClose={() => setSelected(null)}
          onLog={(amount) => logFood(selected, amount)}
          onAddToMeal={(amount) => {
            builder.addFood(selected, amount);
            setSelected(null);
            updateParams({ mode: "meals" });
            notify(t("food.addedToMeal"));
          }}
          onEditMeal={() => {
            builder.startEdit(selected.id);
            setSelected(null);
            updateParams({ mode: "meals" });
          }}
          onDelete={deleteSelected}
          onUpdated={(food) => {
            setSelected(food);
            if (searchInput.trim()) runSearch();
          }}
        />
      ) : null}

      <BarcodeScannerModal
        isOpen={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={lookupBarcode}
      />

      <Toast message={toast.message} action={toast.action} onDone={clearToast} />
    </div>
  );
}
