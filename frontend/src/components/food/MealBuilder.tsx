import { useI18n } from "../../i18n";
import { MealBuilderState, NewIngredientData } from "../../hooks/useMealBuilder";
import {
  IconBowl,
  IconCheck,
  IconChevron,
  IconClose,
  IconPlus,
  IconSearch,
  IconTrash,
} from "../Icons";
import { mealIngredientGrams } from "./types";

export default function MealBuilder({ builder }: { builder: MealBuilderState }) {
  const { t, foodName } = useI18n();

  if (!builder.open) {
    return (
      <div className="toolbar">
        <div>
          <h3 style={{ marginBottom: 4 }}>{t("food.builder.title")}</h3>
          <div className="text-muted">{t("food.builder.intro")}</div>
        </div>
        <button
          className="button button-secondary"
          type="button"
          onClick={() => builder.setOpen(true)}
        >
          <IconBowl />
          {t("food.builder.title")}
        </button>
      </div>
    );
  }

  const numberField = (key: keyof NewIngredientData, label: string) => (
    <label>
      {label}
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        value={builder.newIngredient[key] as number}
        onChange={(e) =>
          builder.setNewIngredient((prev) => ({
            ...prev,
            [key]: Math.max(0, Number(e.target.value)),
          }))
        }
      />
    </label>
  );

  return (
    <div className="stack">
      <div className="card-header" style={{ marginBottom: 0 }}>
        <h2>{builder.editingMealId ? t("food.builder.edit") : t("food.builder.new")}</h2>
        <button
          className="icon-button"
          type="button"
          aria-label={t("common.close")}
          onClick={builder.reset}
        >
          <IconClose />
        </button>
      </div>

      <div className="macro-banner">
        <div>
          <small>{t("common.calories")}</small>
          <strong className="text-cal">{builder.totals.calories}</strong>
        </div>
        <div>
          <small>{t("common.protein")}</small>
          <strong className="text-pro">
            {builder.totals.protein} {t("common.g")}
          </strong>
        </div>
      </div>

      <label>
        {t("food.builder.name")}
        <input
          type="text"
          value={builder.mealName}
          onChange={(e) => builder.setMealName(e.target.value)}
          placeholder={t("food.builder.namePlaceholder")}
        />
      </label>

      <div>
        <label>
          {t("food.builder.addIngredients")}
          <div className="search-bar">
            <IconSearch className="search-icon" />
            <input
              type="search"
              value={builder.searchInput}
              onChange={(e) => builder.searchIngredients(e.target.value)}
              placeholder={t("food.builder.searchPlaceholder")}
            />
          </div>
        </label>
        {builder.searchResults.length > 0 && (
          <div className="suggestions">
            {builder.searchResults.map((ing) => (
              <button key={ing.id} type="button" onClick={() => builder.addFromSearch(ing)}>
                <span>{foodName(ing)}</span>
                <IconPlus width={18} height={18} style={{ color: "var(--pro)" }} />
              </button>
            ))}
          </div>
        )}
      </div>

      {builder.ingredients.length > 0 ? (
        <ul className="list">
          {builder.ingredients.map((ing) => {
            const grams = mealIngredientGrams(ing);
            return (
              <li key={ing.id} className="list-row meal-ingredient-row">
                <div className="list-main">
                  <div className="list-title">{foodName(ing)}</div>
                  <div className="list-meta">
                    <span className="text-cal">
                      {Math.round((ing.caloriesPer100g * grams) / 100)} {t("common.kcal")}
                    </span>
                    {" · "}
                    <span className="text-pro">
                      {Math.round((ing.proteinPer100g * grams) / 100)} {t("common.gProtein")}
                    </span>
                  </div>
                </div>
                <div className="amount-input">
                  {ing.gramsPerUnit && ing.measureMode === "units" ? (
                    <input
                      type="number"
                      inputMode="decimal"
                      aria-label={foodName(ing)}
                      value={ing.units || 1}
                      onChange={(e) =>
                        builder.update(ing.id, { units: Math.max(0, Number(e.target.value)) })
                      }
                      min="0"
                      step="0.25"
                    />
                  ) : (
                    <input
                      type="number"
                      inputMode="decimal"
                      aria-label={foodName(ing)}
                      value={ing.grams || 0}
                      onChange={(e) =>
                        builder.update(ing.id, { grams: Math.max(0, Number(e.target.value)) })
                      }
                      min="0"
                    />
                  )}
                  {ing.gramsPerUnit ? (
                    <select
                      aria-label={t("food.measure")}
                      value={ing.measureMode || "grams"}
                      onChange={(e) =>
                        builder.setMeasureMode(ing.id, e.target.value as "grams" | "units")
                      }
                    >
                      <option value="units">{ing.unitName || t("food.units")}</option>
                      <option value="grams">{t("common.g")}</option>
                    </select>
                  ) : (
                    <span className="text-muted">{t("common.g")}</span>
                  )}
                </div>
                <button
                  className="icon-button danger"
                  type="button"
                  aria-label={t("common.delete")}
                  onClick={() => builder.remove(ing.id)}
                >
                  <IconTrash />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="empty-state" style={{ padding: "12px 0" }}>
          <p>{t("food.builder.empty")}</p>
        </div>
      )}

      <details className="disclosure card-inset card-dashed">
        <summary>
          <IconChevron />
          {t("food.builder.createIngredient")}
        </summary>
        <div className="stack" style={{ marginTop: 12 }}>
          <div className="grid-col-2">
            <label>
              {t("food.field.ingredientName")}
              <input
                type="text"
                value={builder.newIngredient.name}
                onChange={(e) =>
                  builder.setNewIngredient((prev) => ({ ...prev, name: e.target.value }))
                }
              />
            </label>
            {numberField("grams", t("food.field.gramsInMeal"))}
            {numberField("caloriesPer100g", t("food.field.kcal100"))}
            {numberField("proteinPer100g", t("food.field.protein100"))}
            <label>
              {t("food.field.unitName")} <span className="field-hint">{t("common.optional")}</span>
              <input
                type="text"
                value={builder.newIngredient.unitName}
                onChange={(e) =>
                  builder.setNewIngredient((prev) => ({ ...prev, unitName: e.target.value }))
                }
                placeholder={t("food.field.unitPlaceholder")}
              />
            </label>
            {numberField("gramsPerUnit", t("food.field.gramsPerUnit"))}
            {numberField("caloriesPerUnit", t("food.field.kcalPerUnit"))}
            {numberField("proteinPerUnit", t("food.field.proteinPerUnit"))}
          </div>
          <div className="form-actions">
            <button
              className="button"
              type="button"
              disabled={builder.busy}
              onClick={() => builder.createIngredient(true)}
            >
              {t("food.builder.createAndAdd")}
            </button>
            <button
              className="button button-secondary"
              type="button"
              disabled={builder.busy}
              onClick={() => builder.createIngredient(false)}
            >
              {t("food.builder.saveOnly")}
            </button>
          </div>
        </div>
      </details>

      <div className="form-actions">
        <button className="button" type="button" onClick={builder.save} disabled={builder.busy}>
          <IconCheck />
          {builder.busy
            ? t("common.saving")
            : builder.editingMealId
              ? t("food.builder.update")
              : t("food.builder.save")}
        </button>
        <button className="button button-ghost" type="button" onClick={builder.reset}>
          {t("common.cancel")}
        </button>
      </div>
    </div>
  );
}
