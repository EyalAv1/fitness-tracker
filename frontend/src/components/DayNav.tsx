import { addDays, todayLocal } from "../date";
import { useI18n } from "../i18n";
import { IconChevron, IconChevronLeft } from "./Icons";

/** ‹ Today › stepper. Tapping the label opens the native date picker. */
export default function DayNav({
  date,
  onChange,
}: {
  date: string;
  onChange: (date: string) => void;
}) {
  const { t, formatDate } = useI18n();
  const today = todayLocal();
  const label =
    date === today
      ? t("common.today")
      : date === addDays(today, -1)
        ? t("common.yesterday")
        : date === addDays(today, 1)
          ? t("common.tomorrow")
          : formatDate(date, { weekday: "short", day: "numeric", month: "short" });

  return (
    <div className="day-nav">
      <button
        type="button"
        className="icon-button"
        aria-label={t("common.previousDay")}
        onClick={() => onChange(addDays(date, -1))}
      >
        <IconChevronLeft className="flip-rtl" />
      </button>
      <label className="day-nav-label">
        <span>{label}</span>
        <small>{formatDate(date, { day: "numeric", month: "long", year: "numeric" })}</small>
        <input
          type="date"
          value={date}
          aria-label={label}
          onChange={(event) => event.target.value && onChange(event.target.value)}
        />
      </label>
      <button
        type="button"
        className="icon-button"
        aria-label={t("common.nextDay")}
        onClick={() => onChange(addDays(date, 1))}
      >
        <IconChevron className="flip-rtl" />
      </button>
      {date !== today ? (
        <button
          type="button"
          className="button button-ghost button-sm"
          onClick={() => onChange(today)}
        >
          {t("common.backToToday")}
        </button>
      ) : null}
    </div>
  );
}
