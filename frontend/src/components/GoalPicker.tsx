import { useI18n } from "../i18n";

const goals = ["GET_IN_SHAPE", "GAIN_MUSCLE", "BOTH"] as const;

export default function GoalPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (goal: string) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="goal-options" role="group" aria-label={t("goal.label")}>
      {goals.map((goal) => (
        <button
          key={goal}
          type="button"
          className="goal-option"
          aria-pressed={value === goal}
          onClick={() => onChange(goal)}
        >
          {t(`goal.${goal}`)}
          <small>{t(`goal.${goal}.hint`)}</small>
        </button>
      ))}
    </div>
  );
}
