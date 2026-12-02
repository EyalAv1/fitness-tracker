import { useEffect, useRef, useState } from "react";
import { aiApi, foodsApi, logsApi } from "../../api";
import { useI18n } from "../../i18n";
import { IconCamera, IconCheck, IconClose, IconSparkle, IconTrash } from "../Icons";

type ParsedItem = {
  name: string;
  nameHe?: string;
  grams: number;
  caloriesPer100g: number;
  proteinPer100g: number;
  match: null | {
    id: string;
    name: string;
    nameHe?: string | null;
    caloriesPer100g: number;
    proteinPer100g: number;
  };
};

/** Downscale a photo before upload: max 1024 px, JPEG. Keeps requests small. */
async function compressImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });
    const scale = Math.min(1, 1024 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function AiLogPanel({
  date,
  slot,
  slotLabel,
  onLogged,
  notify,
}: {
  date: string;
  slot: string;
  slotLabel: string;
  onLogged: () => void;
  notify: (message: string) => void;
}) {
  const { t, lang } = useI18n();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [text, setText] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [items, setItems] = useState<ParsedItem[] | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    aiApi
      .status()
      .then((status: any) => setEnabled(!!status?.enabled))
      .catch(() => setEnabled(false));
  }, []);

  const values = (item: ParsedItem) => {
    const source = item.match || item;
    return {
      calories: Math.round((source.caloriesPer100g * item.grams) / 100),
      protein: Math.round((source.proteinPer100g * item.grams) / 100),
    };
  };

  const analyze = async () => {
    if (!text.trim() && !image) return;
    setBusy(true);
    try {
      const result = (await aiApi.parseMeal({
        text: text.trim() || undefined,
        image: image || undefined,
      })) as { items: ParsedItem[] };
      setItems(result.items);
      if (!result.items.length) notify(t("ai.nothingFound"));
    } catch (err: any) {
      notify(err.message || t("ai.failed"));
    } finally {
      setBusy(false);
    }
  };

  const logAll = async () => {
    if (!items?.length) return;
    setBusy(true);
    try {
      for (const item of items) {
        let ingredientId = item.match?.id;
        if (!ingredientId) {
          const created = await foodsApi.createIngredient({
            name: item.name,
            caloriesPer100g: item.caloriesPer100g,
            proteinPer100g: item.proteinPer100g,
            isCustom: true,
          });
          ingredientId = created.id;
        }
        await logsApi.addEntry({ date, ingredientId, grams: item.grams, mealSlot: slot });
      }
      notify(t("ai.logged", { n: items.length }));
      setItems(null);
      setText("");
      setImage(null);
      onLogged();
    } catch (err: any) {
      notify(err.message || t("food.error.generic"));
    } finally {
      setBusy(false);
    }
  };

  if (enabled === false) {
    return (
      <div className="empty-state">
        <IconSparkle />
        <h3 style={{ margin: 0 }}>{t("ai.title")}</h3>
        <p>{t("ai.disabled")}</p>
      </div>
    );
  }

  const total = (items || []).reduce(
    (acc, item) => {
      const v = values(item);
      return { calories: acc.calories + v.calories, protein: acc.protein + v.protein };
    },
    { calories: 0, protein: 0 },
  );

  return (
    <div className="stack">
      <div>
        <h3 style={{ marginBottom: 4 }}>{t("ai.title")}</h3>
        <p className="text-muted" style={{ margin: 0 }}>
          {t("ai.intro")}
        </p>
      </div>

      {items === null ? (
        <>
          <textarea
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t("ai.placeholder")}
            dir="auto"
          />
          {image ? (
            <div className="ai-photo">
              <img src={image} alt={t("ai.photoAlt")} />
              <button
                type="button"
                className="icon-button"
                aria-label={t("ai.removePhoto")}
                onClick={() => setImage(null)}
              >
                <IconClose />
              </button>
            </div>
          ) : null}
          <div className="form-actions">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              hidden
              onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) setImage(await compressImage(file));
              }}
            />
            <button
              type="button"
              className="button button-secondary"
              onClick={() => fileRef.current?.click()}
            >
              <IconCamera />
              {image ? t("ai.changePhoto") : t("ai.addPhoto")}
            </button>
            <button
              type="button"
              className="button"
              onClick={analyze}
              disabled={busy || enabled === null || (!text.trim() && !image)}
            >
              <IconSparkle />
              {busy ? t("ai.analyzing") : t("ai.analyze")}
            </button>
          </div>
        </>
      ) : (
        <>
          <ul className="list">
            {items.map((item, index) => {
              const v = values(item);
              const display = lang === "he" ? item.match?.nameHe || item.nameHe || item.name : item.match?.name || item.name;
              return (
                <li key={index} className="list-row meal-ingredient-row">
                  <div className="list-main">
                    <div className="list-title">{display}</div>
                    <div className="list-meta">
                      <span className="text-cal">
                        {v.calories} {t("common.kcal")}
                      </span>
                      {" · "}
                      <span className="text-pro">
                        {v.protein} {t("common.gProtein")}
                      </span>
                      {item.match ? ` · ${t("ai.inDatabase")}` : ` · ${t("ai.estimated")}`}
                    </div>
                  </div>
                  <div className="amount-input">
                    <input
                      type="number"
                      inputMode="decimal"
                      aria-label={display}
                      value={item.grams}
                      min="0"
                      onChange={(e) => {
                        const grams = Math.max(0, Number(e.target.value));
                        setItems((prev) =>
                          prev ? prev.map((it, i) => (i === index ? { ...it, grams } : it)) : prev,
                        );
                      }}
                    />
                    <span className="text-muted">{t("common.g")}</span>
                  </div>
                  <button
                    type="button"
                    className="icon-button danger"
                    aria-label={t("common.delete")}
                    onClick={() =>
                      setItems((prev) => (prev ? prev.filter((_, i) => i !== index) : prev))
                    }
                  >
                    <IconTrash />
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="amount-preview">
            <span>{t("ai.total")}</span>
            <span>
              <span className="text-cal">
                {total.calories} {t("common.kcal")}
              </span>
              {" · "}
              <span className="text-pro">
                {total.protein} {t("common.gProtein")}
              </span>
            </span>
          </div>
          <p className="field-hint" style={{ margin: 0 }}>
            {t("ai.reviewHint")}
          </p>
          <div className="form-actions">
            <button
              type="button"
              className="button"
              onClick={logAll}
              disabled={busy || !items.length}
            >
              <IconCheck />
              {busy ? t("common.saving") : t("ai.logAll", { slot: slotLabel })}
            </button>
            <button type="button" className="button button-ghost" onClick={() => setItems(null)}>
              {t("ai.startOver")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
