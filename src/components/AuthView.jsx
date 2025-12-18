import { useState } from "react";
import { apiRequest } from "../api.js";

export default function AuthView({ onAuth, t }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload = {
        email: form.email,
        password: form.password
      };

      if (mode === "register") {
        payload.name = form.name;
      }

      const result = await apiRequest(endpoint, {
        method: "POST",
        body: JSON.stringify(payload)
      });

      onAuth(result.token, result.user);
    } catch (err) {
      setError(err.message || "Request failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <p className="eyebrow">{t("appName")}</p>
          <h1>{mode === "login" ? t("loginTitle") : t("registerTitle")}</h1>
          <p className="muted">{t("createHint")}</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {mode === "register" && (
            <label>
              <span>{t("nameLabel")}</span>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Alex"
                required
              />
            </label>
          )}

          <label>
            <span>{t("emailLabel")}</span>
            <input
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              placeholder="alex@company.com"
              required
            />
          </label>

          <label>
            <span>{t("passwordLabel")}</span>
            <input
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              placeholder="password"
              required
            />
          </label>

          {error && <div className="alert danger">{error}</div>}

          <button className="btn primary" disabled={busy} type="submit">
            {busy ? t("loading") : mode === "login" ? t("loginButton") : t("registerButton")}
          </button>
        </form>

        <button
          type="button"
          className="link-button"
          onClick={() => setMode(mode === "login" ? "register" : "login")}
        >
          {mode === "login" ? t("switchToRegister") : t("switchToLogin")}
        </button>
      </div>
    </div>
  );
}
