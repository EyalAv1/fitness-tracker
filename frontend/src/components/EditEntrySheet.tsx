import { useState } from "react";
import { MEAL_SLOTS, MealSlot, slotOfEntry } from "../date";
import { useI18n } from "../i18n";
import { LogEntry } from "../types";
import { IconCheck, IconRepeat, IconTrash } from "./Icons";
import { Sheet } from "./ui";

export default function EditEntrySheet({
  entry,
  onClose,
  onSave,
  onLogAgain,
  onDelete,
}: {
  entry: LogEntry;
  onClose: () => void;
  onSave: (changes: { grams: number; mealSlot: MealSlot }) => Promise<void>;
  onLogAgain: () => Promise<void>;
  onDelete: () => void;
}) {
  const { t, foodName } = useI18n();
  const [grams, setGrams] = useState(Math.round(entry.grams));
  const [slot, setSlot] = useState<MealSlot>(slotOfEntry(entry));
  const [busy, setBusy] = useState(false);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet title={t("entry.edit")} subtitle={foodName(entry.product)} onClose={onClose}>
      <form
        className="stack"
        onSubmit={(event) => {
          event.preventDefault();
          if (grams > 0) run(() => onSave({ grams, mealSlot: slot }));
        }}
      >
        <label>
          {t("entry.amount")}
          <input
            type="number"
            inputMode="decimal"
            min="1"
            value={grams}
            onChange={(event) => setGrams(Math.max(0, Number(event.target.value)))}
          />
        </label>
        <div className="quick-amounts">
          {[0.5, 1.5, 2].map((factor) => (
            <button
              key={factor}
              type="button"
              className="chip"
              onClick={() => setGrams(Math.round(entry.grams * factor))}
            >
              ×{factor}
            </button>
          ))}
        </div>
        <div>
          <div className="field-label">{t("slot.label")}</div>
          <div className="segmented" role="group" aria-label={t("slot.label")}>
            {MEAL_SLOTS.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={slot === option}
                onClick={() => setSlot(option)}
              >
                {t(`slot.${option}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="form-actions">
          <button className="button" type="submit" disabled={busy || grams <= 0}>
            <IconCheck />
            {t("common.save")}
          </button>
          <button
            className="button button-secondary"
            type="button"
            disabled={busy}
            onClick={() => run(onLogAgain)}
          >
            <IconRepeat />
            {t("entry.logAgain")}
          </button>
          <button className="button button-danger" type="button" onClick={onDelete}>
            <IconTrash />
            {t("common.delete")}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
