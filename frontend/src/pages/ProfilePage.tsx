import { useCallback, useState } from "react";
import { useAuth } from "../AuthContext";
import { userApi } from "../api";
import GoalPicker from "../components/GoalPicker";
import { PageLoading, Toast } from "../components/ui";
import { LanguageSwitch, useI18n } from "../i18n";

// Sunday-first, as in Israel. 2023-01-01 was a Sunday.
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { t, formatDate, lang } = useI18n();
  const [form, setForm] = useState({
    name: user?.name || "",
    age: user?.age || 0,
    gender: user?.gender || "MALE",
    weightKg: user?.weightKg || 0,
    heightCm: user?.heightCm || 0,
    progressGoal: user?.progressGoal || "BOTH",
    autoCalculate: user?.autoCalculate ?? true,
    customCalorieGoal: user?.customCalorieGoal || 0,
    customProteinGoal: user?.customProteinGoal || 0,
    workoutDays: user?.workoutDays || [],
  });
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const clearMessage = useCallback(() => setMessage(""), []);

  const handleChange = (key: string, value: unknown) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const toggleDay = (day: number) =>
    setForm((prev) => ({
      ...prev,
      workoutDays: prev.workoutDays.includes(day)
        ? prev.workoutDays.filter((d) => d !== day)
        : [...prev.workoutDays, day].sort(),
    }));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    setSaving(true);
    try {
      await userApi.updateProfile(form);
      setMessage(t("profile.saved"));
      refreshUser();
    } catch (err: any) {
      setMessage(err.message || t("profile.saveFailed"));
    } finally {
      setSaving(false);
    }
  };

  if (!user) return <PageLoading label={t("common.loading")} />;

  const displayName = user.name || user.email;

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="row" style={{ gap: 16, flexWrap: "nowrap" }}>
          <div className="avatar" style={{ width: 56, height: 56, fontSize: "1.4rem" }}>
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <h1>{t("nav.profile")}</h1>
            <p>{user.email}</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <section className="card stack">
          <h2>{t("goal.label")}</h2>
          <GoalPicker
            value={form.progressGoal}
            onChange={(goal) => handleChange("progressGoal", goal)}
          />
        </section>

        <section className="card stack">
          <div>
            <h2>{t("profile.schedule")}</h2>
            <p className="text-muted" style={{ margin: 0 }}>
              {t("profile.scheduleIntro")}
            </p>
          </div>
          <div className="weekday-picker" role="group" aria-label={t("profile.schedule")}>
            {WEEKDAYS.map((day) => {
              const sample = `2023-01-0${day + 1}`;
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={form.workoutDays.includes(day)}
                  aria-label={formatDate(sample, { weekday: "long" })}
                  onClick={() => toggleDay(day)}
                >
                  {formatDate(sample, { weekday: lang === "he" ? "narrow" : "short" })}
                </button>
              );
            })}
          </div>
          <p className="field-hint" style={{ margin: 0 }}>
            {t("profile.scheduleCount", { n: form.workoutDays.length })}
          </p>
        </section>

        <section className="card stack">
          <h2>{t("profile.body")}</h2>
          <div className="grid-col-2">
            <label>
              {t("body.name")}
              <input
                value={form.name}
                onChange={(e) => handleChange("name", e.target.value)}
                autoComplete="name"
              />
            </label>
            <label>
              {t("body.gender")}
              <select value={form.gender} onChange={(e) => handleChange("gender", e.target.value)}>
                <option value="MALE">{t("body.gender.MALE")}</option>
                <option value="FEMALE">{t("body.gender.FEMALE")}</option>
                <option value="OTHER">{t("body.gender.OTHER")}</option>
              </select>
            </label>
            <label>
              {t("body.age")}
              <input
                type="number"
                inputMode="numeric"
                value={form.age}
                onChange={(e) => handleChange("age", Number(e.target.value))}
              />
            </label>
            <label>
              {t("body.weight")}
              <input
                type="number"
                inputMode="decimal"
                value={form.weightKg}
                onChange={(e) => handleChange("weightKg", Number(e.target.value))}
              />
            </label>
            <label>
              {t("body.height")}
              <input
                type="number"
                inputMode="decimal"
                value={form.heightCm}
                onChange={(e) => handleChange("heightCm", Number(e.target.value))}
              />
            </label>
          </div>
          <p className="field-hint" style={{ margin: 0 }}>
            {t("profile.weightHint")}
          </p>
        </section>

        <section className="card stack">
          <h2>{t("profile.targets")}</h2>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={form.autoCalculate}
              onChange={(e) => handleChange("autoCalculate", e.target.checked)}
            />
            {t("profile.autoCalculate")}
          </label>
          {!form.autoCalculate && (
            <div className="grid-col-2">
              <label>
                <span className="text-cal">{t("profile.customCalories")}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={form.customCalorieGoal}
                  onChange={(e) => handleChange("customCalorieGoal", Number(e.target.value))}
                />
              </label>
              <label>
                <span className="text-pro">{t("profile.customProtein")}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={form.customProteinGoal}
                  onChange={(e) => handleChange("customProteinGoal", Number(e.target.value))}
                />
              </label>
            </div>
          )}
        </section>

        <section className="card toolbar">
          <div>
            <h2 style={{ marginBottom: 4 }}>{t("lang.label")}</h2>
            <div className="text-muted">{t("profile.languageHint")}</div>
          </div>
          <LanguageSwitch />
        </section>

        <button className="button button-block" disabled={saving}>
          {saving ? t("common.saving") : t("profile.save")}
        </button>
      </form>

      <Toast message={message} onDone={clearMessage} />
    </div>
  );
}
