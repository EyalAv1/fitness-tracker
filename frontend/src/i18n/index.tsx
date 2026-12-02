import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import en, { TranslationKey } from "./en";
import he from "./he";

export type Lang = "en" | "he";
export type { TranslationKey };

const dictionaries: Record<Lang, Record<TranslationKey, string>> = { en, he };
const storageKey = "ft_lang";

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === "en" || saved === "he") return saved;
  } catch {
    // storage unavailable
  }
  return navigator.language?.toLowerCase().startsWith("he") ? "he" : "en";
}

type I18nValue = {
  lang: Lang;
  dir: "ltr" | "rtl";
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  /** Pick the Hebrew name of a food when available and the UI is Hebrew. */
  foodName: (food: { name: string; nameHe?: string | null }) => string;
  formatDate: (isoDate: string, options: Intl.DateTimeFormatOptions) => string;
  locale: string;
};

const I18nContext = createContext<I18nValue | undefined>(undefined);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const dir = lang === "he" ? "rtl" : "ltr";
  const locale = lang === "he" ? "he-IL" : "en-GB";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // ignore
    }
  }, []);

  const value = useMemo<I18nValue>(() => {
    const dict = dictionaries[lang];
    return {
      lang,
      dir,
      locale,
      setLang,
      t: (key, vars) => {
        let text = dict[key] ?? en[key] ?? key;
        if (vars) {
          for (const [name, val] of Object.entries(vars)) {
            text = text.split(`{${name}}`).join(String(val));
          }
        }
        return text;
      },
      foodName: (food) =>
        lang === "he" && food.nameHe ? food.nameHe : food.name,
      formatDate: (isoDate, options) =>
        new Date(`${isoDate}T00:00:00`).toLocaleDateString(locale, options),
    };
  }, [lang, dir, locale, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useI18n must be used within I18nProvider");
  return context;
}

export function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="lang-switch" role="group" aria-label={t("lang.label")}>
      <button
        type="button"
        aria-pressed={lang === "en"}
        onClick={() => setLang("en")}
        lang="en"
      >
        EN
      </button>
      <button
        type="button"
        aria-pressed={lang === "he"}
        onClick={() => setLang("he")}
        lang="he"
      >
        עב
      </button>
    </div>
  );
}
