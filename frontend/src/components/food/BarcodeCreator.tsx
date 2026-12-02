import { useEffect, useRef } from "react";
import { useI18n } from "../../i18n";
import { IconBarcode } from "../Icons";

export const emptyBarcodeProduct = {
  barcode: "",
  name: "",
  brand: "",
  servingName: "",
  servingWeightGrams: 0,
  servingSize: "",
  caloriesPer100g: 0,
  proteinPer100g: 0,
  caloriesPerServing: 0,
  proteinPerServing: 0,
};

export type BarcodeProductDraft = typeof emptyBarcodeProduct;

/** Form shown when a scanned or typed barcode isn't in the database yet. */
export default function BarcodeCreator({
  data,
  onChange,
  onSubmit,
  onCancel,
  busy,
}: {
  data: BarcodeProductDraft;
  onChange: (data: BarcodeProductDraft) => void;
  onSubmit: () => void;
  onCancel: () => void;
  busy: boolean;
}) {
  const { t } = useI18n();
  const sectionRef = useRef<HTMLElement | null>(null);
  const nameRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    const timer = window.setTimeout(() => nameRef.current?.focus(), 180);
    return () => window.clearTimeout(timer);
  }, [data.barcode]);

  const text = (key: "name" | "brand" | "servingName", label: string, optional = false, placeholder?: string) => (
    <label>
      {label} {optional ? <span className="field-hint">{t("common.optional")}</span> : null}
      <input
        ref={key === "name" ? nameRef : undefined}
        type="text"
        value={data[key]}
        placeholder={placeholder}
        onChange={(e) => onChange({ ...data, [key]: e.target.value })}
        required={!optional}
      />
    </label>
  );

  const number = (
    key: "caloriesPer100g" | "proteinPer100g" | "servingWeightGrams" | "caloriesPerServing" | "proteinPerServing",
    label: string,
    optional = false,
  ) => (
    <label>
      {label} {optional ? <span className="field-hint">{t("common.optional")}</span> : null}
      <input
        type="number"
        inputMode="decimal"
        min="0"
        step="0.01"
        value={data[key]}
        onChange={(e) => onChange({ ...data, [key]: Math.max(0, Number(e.target.value)) })}
        required={!optional}
      />
    </label>
  );

  return (
    <section className="card callout" ref={sectionRef}>
      <div className="card-header">
        <h3>{t("food.barcode.addTitle")}</h3>
        <span className="pill pill-cal">
          <IconBarcode />
          {data.barcode}
        </span>
      </div>
      <p className="text-muted">{t("food.barcode.addIntro")}</p>
      <div className="grid-col-2">
        {text("name", t("food.field.productName"))}
        {text("brand", t("food.field.brand"), true)}
        {number("caloriesPer100g", t("food.field.kcal100"))}
        {number("proteinPer100g", t("food.field.protein100"))}
        {text("servingName", t("food.field.servingName"), true, t("food.field.servingPlaceholder"))}
        {number("servingWeightGrams", t("food.field.servingWeight"), true)}
        {number("caloriesPerServing", t("food.field.kcalPerServing"), true)}
        {number("proteinPerServing", t("food.field.proteinPerServing"), true)}
      </div>
      <div className="form-actions" style={{ marginTop: 16 }}>
        <button className="button" type="button" onClick={onSubmit} disabled={busy}>
          {busy ? t("common.saving") : t("food.barcode.addProduct")}
        </button>
        <button className="button button-ghost" type="button" onClick={onCancel}>
          {t("common.cancel")}
        </button>
      </div>
    </section>
  );
}
