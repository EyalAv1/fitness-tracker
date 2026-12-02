import { useCallback, useState } from "react";
import { useAuth } from "../AuthContext";
import { userApi } from "../api";
import GoalPicker from "../components/GoalPicker";
import { PageLoading, Toast } from "../components/ui";

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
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
  });
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const clearMessage = useCallback(() => setMessage(""), []);

  const handleChange = (key: string, value: string | number | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    setSaving(true);
    try {
      await userApi.updateProfile(form);
      setMessage("✓ Profile saved");
      refreshUser();
    } catch (err: any) {
      setMessage(err.message || "Couldn't save your profile. Try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!user) return <PageLoading label="Loading profile" />;

  const displayName = user.name || user.email;

  return (
    <div className="page-shell">
      <div className="page-header">
        <div className="row" style={{ gap: 16, flexWrap: "nowrap" }}>
          <div
            className="avatar"
            style={{ width: 56, height: 56, fontSize: "1.4rem" }}
          >
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div style={{ minWidth: 0 }}>
            <h1>Profile</h1>
            <p>{user.email}</p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <section className="card stack">
          <h2>Goal</h2>
          <GoalPicker
            value={form.progressGoal}
            onChange={(goal) => handleChange("progressGoal", goal)}
          />
        </section>

        <section className="card stack">
          <h2>Body</h2>
          <div className="grid-col-2">
            <label>
              Name
              <input
                value={form.name}
                onChange={(e) => handleChange("name", e.target.value)}
                autoComplete="name"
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
              Age
              <input
                type="number"
                inputMode="numeric"
                value={form.age}
                onChange={(e) => handleChange("age", Number(e.target.value))}
              />
            </label>
            <label>
              Weight (kg)
              <input
                type="number"
                inputMode="decimal"
                value={form.weightKg}
                onChange={(e) =>
                  handleChange("weightKg", Number(e.target.value))
                }
              />
            </label>
            <label>
              Height (cm)
              <input
                type="number"
                inputMode="decimal"
                value={form.heightCm}
                onChange={(e) =>
                  handleChange("heightCm", Number(e.target.value))
                }
              />
            </label>
          </div>
        </section>

        <section className="card stack">
          <h2>Daily targets</h2>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={form.autoCalculate}
              onChange={(e) => handleChange("autoCalculate", e.target.checked)}
            />
            Calculate my targets from my body and goal
          </label>
          {!form.autoCalculate && (
            <div className="grid-col-2">
              <label>
                <span className="text-cal">Calories (kcal)</span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={form.customCalorieGoal}
                  onChange={(e) =>
                    handleChange("customCalorieGoal", Number(e.target.value))
                  }
                />
              </label>
              <label>
                <span className="text-pro">Protein (g)</span>
                <input
                  type="number"
                  inputMode="numeric"
                  value={form.customProteinGoal}
                  onChange={(e) =>
                    handleChange("customProteinGoal", Number(e.target.value))
                  }
                />
              </label>
            </div>
          )}
        </section>

        <button className="button button-block" disabled={saving}>
          {saving ? "Saving..." : "Save profile"}
        </button>
      </form>

      <Toast message={message} onDone={clearMessage} />
    </div>
  );
}
