import { useState } from "react";
import { useAuth } from "../AuthContext";
import { userApi } from "../api";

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

  const handleChange = (key: string, value: string | number | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setMessage("");
    try {
      await userApi.updateProfile(form);
      setMessage("Profile updated successfully");
      refreshUser();
    } catch (err: any) {
      setMessage(err.message || "Unable to update profile");
    }
  };

  if (!user) return <div className="page-shell">Loading profile...</div>;

  return (
    <div className="page-shell">
      <div className="page-header">
        <div>
          <h1>My profile</h1>
          <p>
            Review and update your goals, body metrics, and account settings.
          </p>
        </div>
      </div>

      <section className="card">
        <form className="grid-col-2" onSubmit={handleSubmit}>
          <label>
            Name
            <input
              value={form.name}
              onChange={(e) => handleChange("name", e.target.value)}
            />
          </label>
          <label>
            Email
            <input value={user.email} disabled />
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
              type="number"
              value={form.age}
              onChange={(e) => handleChange("age", Number(e.target.value))}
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
              type="number"
              value={form.weightKg}
              onChange={(e) => handleChange("weightKg", Number(e.target.value))}
            />
          </label>
          <label>
            Height (cm)
            <input
              type="number"
              value={form.heightCm}
              onChange={(e) => handleChange("heightCm", Number(e.target.value))}
            />
          </label>
          <div className="checkbox-row">
            <label>
              <input
                type="checkbox"
                checked={form.autoCalculate}
                onChange={(e) =>
                  handleChange("autoCalculate", e.target.checked)
                }
              />
              Auto-calculate daily goals
            </label>
          </div>
          {!form.autoCalculate && (
            <>
              <label>
                Daily calorie goal
                <input
                  type="number"
                  value={form.customCalorieGoal}
                  onChange={(e) =>
                    handleChange("customCalorieGoal", Number(e.target.value))
                  }
                />
              </label>
              <label>
                Daily protein goal
                <input
                  type="number"
                  value={form.customProteinGoal}
                  onChange={(e) =>
                    handleChange("customProteinGoal", Number(e.target.value))
                  }
                />
              </label>
            </>
          )}
          {message ? <div className="form-note">{message}</div> : null}
          <button className="button">Save profile</button>
        </form>
      </section>
    </div>
  );
}
