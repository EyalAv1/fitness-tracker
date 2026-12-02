import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../AuthContext";
import AuthLayout from "../components/AuthLayout";
import { useI18n } from "../i18n";

export default function LoginPage() {
  const { login } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err: any) {
      setError(err.message || t("auth.login.failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      headline={t("auth.login.headline")}
      intro={t("auth.login.intro")}
    >
      <h2>{t("auth.login.title")}</h2>
      <p>{t("auth.login.subtitle")}</p>
      <form onSubmit={handleSubmit}>
        <label>
          {t("auth.email")}
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            autoComplete="email"
            inputMode="email"
            required
          />
        </label>
        <label>
          {t("auth.password")}
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        {error ? <div className="form-error">{error}</div> : null}
        <button className="button button-block" disabled={submitting}>
          {submitting ? t("auth.login.submitting") : t("auth.login.submit")}
        </button>
      </form>
      <p className="form-note">
        {t("auth.login.newHere")}{" "}
        <Link to="/register">{t("auth.login.createAccount")}</Link>
      </p>
    </AuthLayout>
  );
}
