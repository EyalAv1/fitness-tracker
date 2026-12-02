import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import AuthLayout from "../components/AuthLayout";
import GoalPicker from "../components/GoalPicker";

export default function RegisterPage() {
  const { register } = useAuth();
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
      setError(err.message || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      wide
      headline="Build the habit, one day at a time."
      intro="Set your goal once. We'll turn it into daily calorie and protein targets."
    >
      <h2>Create account</h2>
      <p>Takes about a minute.</p>
      <form onSubmit={handleSubmit}>
        <fieldset>
          <legend>Your account</legend>
          <label>
            Name
            <input
              value={form.name}
              onChange={(e) => handleChange("name", e.target.value)}
              autoComplete="name"
              required
            />
          </label>
          <div className="grid-col-2">
            <label>
              Email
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
              Password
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
          <legend>Your goal</legend>
          <GoalPicker
            value={form.progressGoal}
            onChange={(goal) => handleChange("progressGoal", goal)}
          />
        </fieldset>

        <fieldset>
          <legend>Your body</legend>
          <div className="grid-col-2">
            <label>
              Age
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
              Gender
              <select
                value={form.gender}
                onChange={(e) => handleChange("gender", e.target.value)}
              >
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </label>
            <label>
              Weight (kg)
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
              Height (cm)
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
            Calculate my daily goals from these numbers
          </label>
          {!form.autoCalculate && (
            <div className="grid-col-2">
              <label>
                Daily calorie goal (kcal)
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
                Daily protein goal (g)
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
          {submitting ? "Creating account..." : "Create account"}
        </button>
      </form>
      <p className="form-note">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
