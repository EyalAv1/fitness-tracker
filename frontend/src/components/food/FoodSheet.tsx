import { useState } from "react";
import { foodsApi } from "../../api";
import { todayLocal } from "../../date";
import { useI18n } from "../../i18n";
import { IconBowl, IconEdit, IconPlus, IconTrash } from "../Icons";
import { Sheet } from "../ui";
import { FoodResult, getServingLabel, getServingWeight, hasUnits } from "./types";

type Measure = "grams" | "units" | "servings";

export type LogAmount = { grams?: number; units?: number };

/** Detail sheet for a chosen food: log it, add it to a meal, edit or delete it. */
export default function FoodSheet({
  food,
  date,
  slotLabel,
  busy,
  mealBuilderOpen,
  onClose,
  onLog,
  onAddToMeal,
  onEditMeal,
  onDelete,
  onUpdated,
  notify,
}: {
  food: FoodResult;
  date: string;
  slotLabel: string;
  busy: boolean;
  mealBuilderOpen: boolean;
  onClose: () => void;
  onLog: (amount: LogAmount) => void;
  onAddToMeal: (amount: LogAmount) => void;
  onEditMeal: () => void;
  onDelete: () => void;
  onUpdated: (food: FoodResult) => void;
  notify: (message: string) => void;
}) {
  const { t, foodName, formatDate } = useI18n();
  const servingWeight = getServingWeight(food);
  const servingLabel = getServingLabel(food, t("food.serving"));
  const unitsAvailable = hasUnits(food);
  const defaultMeasure: Measure = unitsAvailable ? "units" : servingWeight ? "servings" : "grams";

  const [measure, setMeasure] = useState<Measure>(defaultMeasure);
  const [grams, setGrams] = useState(Math.round(food.lastGrams || 100));
  const [count, setCount] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [editor, setEditor] = useState<null | {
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
  const [saving, setSaving] = useState(false);

  const effectiveGrams =
    measure === "units" && food.gramsPerUnit
      ? count * food.gramsPerUnit
      : measure === "servings" && servingWeight
        ? count * servingWeight
        : grams;
  const preview = {
    calories: Math.round(((food.caloriesPer100g || 0) * effectiveGrams) / 100),
    protein: Math.round(((food.proteinPer100g || 0) * effectiveGrams) / 100),
  };

  const amount = (): LogAmount =>
    measure === "units" ? { units: count } : { grams: Math.max(0, effectiveGrams) };

  const dateLabel =
    date === todayLocal()
      ? t("common.today")
      : formatDate(date, { month: "short", day: "numeric" });

  const kindLabel =
    food.kind === "meal"
      ? t("food.kind.meal")
      : food.kind === "barcodeProduct"
        ? t("food.kind.barcode")
        : t("food.kind.ingredient");

  const gramChips = Array.from(
    new Set([food.lastGrams ? Math.round(food.lastGrams) : null, 50, 100, 150, 200].filter(
      (value): value is number => !!value,
    )),
  ).slice(0, 5);

  const saveEditor = async () => {
    if (!editor) return;
    if (!editor.name.trim()) return notify(t("food.error.ingredientName"));
    setSaving(true);
    try {
      const positive = (value: number) => (value > 0 ? Number(value) : undefined);
      const updated = await foodsApi.updateIngredient(food.id, {
        name: editor.name.trim(),
        caloriesPer100g: Number(editor.caloriesPer100g),
        proteinPer100g: Number(editor.proteinPer100g),
        unitName: editor.unitName || undefined,
        gramsPerUnit: positive(editor.gramsPerUnit),
        caloriesPerUnit: positive(editor.caloriesPerUnit),
        proteinPerUnit: positive(editor.proteinPerUnit),
        servingName: editor.servingName || undefined,
        servingWeightGrams: positive(editor.servingWeightGrams),
      });
      onUpdated({ ...food, ...updated, kind: "ingredient" });
      setEditor(null);
      notify(t("food.ingredientUpdated"));
    } catch (err: any) {
      notify(err.message || t("food.error.generic"));
    } finally {
      setSaving(false);
    }
  };

  const editorNumber = (key: Exclude<keyof NonNullable<typeof editor>, "name" | "unitName" | "servingName">, label: string) => (
    <label>
      {label}
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        value={editor ? editor[key] : 0}
        onChange={(e) =>
          setEditor((prev) => (prev ? { ...prev, [key]: Math.max(0, Number(e.target.value)) } : prev))
        }
      />
    </label>
  );

  const editorText = (key: "name" | "unitName" | "servingName", label: string) => (
    <label>
      {label}
      <input
        type="text"
        value={editor ? editor[key] : ""}
        onChange={(e) => setEditor((prev) => (prev ? { ...prev, [key]: e.target.value } : prev))}
      />
    </label>
  );

  const measureSwitch = (
    <div className="segmented" role="group" aria-label={t("food.measure")}>
      {unitsAvailable ? (
        <button type="button" aria-pressed={measure === "units"} onClick={() => setMeasure("units")}>
          {food.unitName}
        </button>
      ) : servingWeight ? (
        <button type="button" aria-pressed={measure === "servings"} onClick={() => setMeasure("servings")}>
          {servingLabel}
        </button>
      ) : null}
      <button type="button" aria-pressed={measure === "grams"} onClick={() => setMeasure("grams")}>
        {t("common.grams")}
      </button>
    </div>
  );

  return (
    <Sheet
      title={foodName(food)}
      subtitle={
        <span className="row" style={{ gap: 6 }}>
          <span className="pill">{kindLabel}</span>
          {food.kind !== "meal" ? (
            <>
              <span className="pill pill-cal">
                {Math.round(food.caloriesPer100g || 0)} {t("common.kcal")} / 100 {t("common.g")}
              </span>
              <span className="pill pill-pro">
                {Math.round(food.proteinPer100g || 0)} {t("common.gProtein")} / 100 {t("common.g")}
              </span>
            </>
          ) : null}
        </span>
      }
      onClose={onClose}
    >
      <div className="stack">
        {food.kind === "meal" ? (
          <div className="card-inset stack">
            <p className="text-muted" style={{ margin: 0 }}>
              {t("food.meal.summary", { n: food.ingredients?.length || 0 })}
            </p>
            <button className="button button-block" type="button" onClick={() => onLog({})} disabled={busy}>
              <IconPlus />
              {t("food.logTo", { slot: slotLabel, date: dateLabel })}
            </button>
          </div>
        ) : (
          <>
            {unitsAvailable || servingWeight ? (
              <div className="text-muted">
                1 {unitsAvailable ? food.unitName : servingLabel} ={" "}
                {Math.round(unitsAvailable ? Number(food.gramsPerUnit) : Number(servingWeight))}{" "}
                {t("common.g")}
              </div>
            ) : null}

            <div className="card-inset stack">
              {unitsAvailable || servingWeight ? measureSwitch : null}
              <div className="quick-amounts">
                {measure === "grams"
                  ? gramChips.map((value) => (
                      <button
                        key={value}
                        type="button"
                        className="chip"
                        aria-pressed={grams === value}
                        onClick={() => setGrams(value)}
                      >
                        {value === Math.round(food.lastGrams || -1)
                          ? t("food.lastAmount", { n: value })
                          : `${value} ${t("common.g")}`}
                      </button>
                    ))
                  : [0.5, 1, 1.5, 2].map((value) => (
                      <button
                        key={value}
                        type="button"
                        className="chip"
                        aria-pressed={count === value}
                        onClick={() => setCount(value)}
                      >
                        {value === 0.5 ? "½" : value === 1.5 ? "1½" : value}
                      </button>
                    ))}
              </div>
              <div className="row" style={{ flexWrap: "nowrap" }}>
                {measure === "grams" ? (
                  <input
                    type="number"
                    inputMode="decimal"
                    aria-label={t("common.grams")}
                    value={grams}
                    onChange={(e) => setGrams(Math.max(0, Number(e.target.value)))}
                  />
                ) : (
                  <input
                    type="number"
                    inputMode="decimal"
                    aria-label={measure === "units" ? String(food.unitName) : servingLabel}
                    min="0"
                    step="0.25"
                    value={count}
                    onChange={(e) => setCount(Math.max(0, Number(e.target.value)))}
                  />
                )}
                <button className="button" type="button" onClick={() => onLog(amount())} disabled={busy || effectiveGrams <= 0}>
                  <IconPlus />
                  {t("food.log")}
                </button>
              </div>
              <div className="amount-preview">
                <span>{t("food.logTo", { slot: slotLabel, date: dateLabel })}</span>
                <span>
                  <span className="text-cal">
                    {preview.calories} {t("common.kcal")}
                  </span>
                  {" · "}
                  <span className="text-pro">
                    {preview.protein} {t("common.gProtein")}
                  </span>
                </span>
              </div>
            </div>

            {food.kind === "ingredient" ? (
              <button
                className="button button-secondary"
                type="button"
                onClick={() => onAddToMeal(amount())}
              >
                <IconBowl />
                {mealBuilderOpen ? t("food.addToCurrentMeal") : t("food.addToNewMeal")}
              </button>
            ) : null}
          </>
        )}

        {editor ? (
          <div className="card-inset stack">
            <h4 style={{ margin: 0 }}>{t("food.editIngredient")}</h4>
            <div className="grid-col-2">
              {editorText("name", t("food.field.ingredientName"))}
              {editorNumber("caloriesPer100g", t("food.field.kcal100"))}
              {editorNumber("proteinPer100g", t("food.field.protein100"))}
              {editorText("unitName", t("food.field.unitName"))}
              {editorNumber("gramsPerUnit", t("food.field.gramsPerUnit"))}
              {editorNumber("caloriesPerUnit", t("food.field.kcalPerUnit"))}
              {editorNumber("proteinPerUnit", t("food.field.proteinPerUnit"))}
              {editorText("servingName", t("food.field.servingName"))}
              {editorNumber("servingWeightGrams", t("food.field.servingWeight"))}
            </div>
            <div className="form-actions">
              <button className="button" type="button" onClick={saveEditor} disabled={saving}>
                {saving ? t("common.saving") : t("common.save")}
              </button>
              <button className="button button-ghost" type="button" onClick={() => setEditor(null)}>
                {t("common.cancel")}
              </button>
            </div>
          </div>
        ) : food.kind !== "barcodeProduct" ? (
          <div className="form-actions">
            <button
              className="button button-secondary button-sm"
              type="button"
              disabled={busy}
              onClick={() =>
                food.kind === "meal"
                  ? onEditMeal()
                  : setEditor({
                      name: food.name,
                      caloriesPer100g: Number(food.caloriesPer100g || 0),
                      proteinPer100g: Number(food.proteinPer100g || 0),
                      unitName: String(food.unitName || ""),
                      gramsPerUnit: Number(food.gramsPerUnit || 0),
                      caloriesPerUnit: Number(food.caloriesPerUnit || 0),
                      proteinPerUnit: Number(food.proteinPerUnit || 0),
                      servingName: String(food.servingName || ""),
                      servingWeightGrams: Number(food.servingWeightGrams || 0),
                    })
              }
            >
              <IconEdit />
              {food.kind === "meal" ? t("food.editMeal") : t("food.editIngredient")}
            </button>
            <button
              className="button button-danger button-sm"
              type="button"
              disabled={busy}
              onClick={() => (confirmDelete ? onDelete() : setConfirmDelete(true))}
            >
              <IconTrash />
              {confirmDelete
                ? t("food.confirmDelete")
                : food.kind === "meal"
                  ? t("food.deleteMeal")
                  : t("food.deleteIngredient")}
            </button>
          </div>
        ) : null}
      </div>
    </Sheet>
  );
}
