import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import AuthLayout from "../components/AuthLayout";
import GoalPicker from "../components/GoalPicker";
import { useI18n } from "../i18n";

export default function RegisterPage() {
  const { register } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    age: 25,
    gender: "MALE",
    weightKg: 70,
    heightCm: 170,
    progressGoal: "BOTH",
    autoCalculate: true,
    customCalorieGoal: 2000,
    customProteinGoal: 120,
  });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (key: string, value: string | number | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message || t("auth.register.failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      wide
      headline={t("auth.register.headline")}
      intro={t("auth.register.intro")}
    >
      <h2>{t("auth.register.title")}</h2>
      <p>{t("auth.register.subtitle")}</p>
      <form onSubmit={handleSubmit}>
        <fieldset>
          <legend>{t("auth.register.account")}</legend>
          <label>
            {t("body.name")}
            <input
              value={form.name}
              onChange={(e) => handleChange("name", e.target.value)}
              autoComplete="name"
              required
            />
          </label>
          <div className="grid-col-2">
            <label>
              {t("auth.email")}
              <input
                value={form.email}
                onChange={(e) => handleChange("email", e.target.value)}
                type="email"
                autoComplete="email"
                inputMode="email"
                required
              />
            </label>
            <label>
              {t("auth.password")}
              <input
                value={form.password}
                onChange={(e) => handleChange("password", e.target.value)}
                type="password"
                autoComplete="new-password"
                required
              />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend>{t("auth.register.goal")}</legend>
          <GoalPicker
            value={form.progressGoal}
            onChange={(goal) => handleChange("progressGoal", goal)}
          />
        </fieldset>

        <fieldset>
          <legend>{t("auth.register.body")}</legend>
          <div className="grid-col-2">
            <label>
              {t("body.age")}
              <input
                value={form.age}
                onChange={(e) => handleChange("age", Number(e.target.value))}
                type="number"
                inputMode="numeric"
                min={10}
                required
              />
            </label>
            <label>
              {t("body.gender")}
              <select
                value={form.gender}
                onChange={(e) => handleChange("gender", e.target.value)}
              >
                <option value="MALE">{t("body.gender.MALE")}</option>
                <option value="FEMALE">{t("body.gender.FEMALE")}</option>
                <option value="OTHER">{t("body.gender.OTHER")}</option>
              </select>
            </label>
            <label>
              {t("body.weight")}
              <input
                value={form.weightKg}
                onChange={(e) =>
                  handleChange("weightKg", Number(e.target.value))
                }
                type="number"
                inputMode="decimal"
                min={30}
                required
              />
            </label>
            <label>
              {t("body.height")}
              <input
                value={form.heightCm}
                onChange={(e) =>
                  handleChange("heightCm", Number(e.target.value))
                }
                type="number"
                inputMode="decimal"
                min={100}
                required
              />
            </label>
          </div>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={form.autoCalculate}
              onChange={(e) => handleChange("autoCalculate", e.target.checked)}
            />
            {t("body.autoCalculate")}
          </label>
          {!form.autoCalculate && (
            <div className="grid-col-2">
              <label>
                {t("body.calorieGoal")}
                <input
                  value={form.customCalorieGoal}
                  onChange={(e) =>
                    handleChange("customCalorieGoal", Number(e.target.value))
                  }
                  type="number"
                  inputMode="numeric"
                />
              </label>
              <label>
                {t("body.proteinGoal")}
                <input
                  value={form.customProteinGoal}
                  onChange={(e) =>
                    handleChange("customProteinGoal", Number(e.target.value))
                  }
                  type="number"
                  inputMode="numeric"
                />
              </label>
            </div>
          )}
        </fieldset>

        {error ? <div className="form-error">{error}</div> : null}
        <button className="button button-block" disabled={submitting}>
          {submitting ? t("auth.register.submitting") : t("auth.register.submit")}
        </button>
      </form>
      <p className="form-note">
        {t("auth.register.haveAccount")}{" "}
        <Link to="/login">{t("auth.register.signIn")}</Link>
      </p>
    </AuthLayout>
  );
}
