import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../AuthContext";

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

  const handleChange = (key: string, value: string | number | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    try {
      await register(form);
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message || "Registration failed");
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card wide-card">
        <h1>Create account</h1>
        <p>
          Register once and start tracking calories, protein, meals, and
          workouts.
        </p>
        <form onSubmit={handleSubmit}>
          <div className="grid-col-2">
            <label>
              Name
              <input
                value={form.name}
                onChange={(e) => handleChange("name", e.target.value)}
                required
              />
            </label>
            <label>
              Email
              <input
                value={form.email}
                onChange={(e) => handleChange("email", e.target.value)}
                type="email"
                required
              />
            </label>
            <label>
              Password
              <input
                value={form.password}
                onChange={(e) => handleChange("password", e.target.value)}
                type="password"
                required
              />
            </label>
            <label>
              Goal
              <select
                value={form.progressGoal}
                onChange={(e) => handleChange("progressGoal", e.target.value)}
              >
                <option value="GET_IN_SHAPE">Get in shape</option>
                <option value="GAIN_MUSCLE">Gain muscle</option>
                <option value="BOTH">Both</option>
              </select>
            </label>
            <label>
              Age
              <input
                value={form.age}
                onChange={(e) => handleChange("age", Number(e.target.value))}
                type="number"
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
                min={100}
                required
              />
            </label>
          </div>
          <div className="checkbox-row">
            <label>
              <input
                type="checkbox"
                checked={form.autoCalculate}
                onChange={(e) =>
                  handleChange("autoCalculate", e.target.checked)
                }
              />
              Automatically calculate goals from body metrics
            </label>
          </div>
          {!form.autoCalculate && (
            <div className="grid-col-2">
              <label>
                Daily calorie goal
                <input
                  value={form.customCalorieGoal}
                  onChange={(e) =>
                    handleChange("customCalorieGoal", Number(e.target.value))
                  }
                  type="number"
                />
              </label>
              <label>
                Daily protein goal
                <input
                  value={form.customProteinGoal}
                  onChange={(e) =>
                    handleChange("customProteinGoal", Number(e.target.value))
                  }
                  type="number"
                />
              </label>
            </div>
          )}
          {error ? <div className="form-error">{error}</div> : null}
          <button className="button">Create account</button>
        </form>
        <p className="form-note">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
