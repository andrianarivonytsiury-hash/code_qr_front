import { useEffect, useMemo, useState } from "react";
import AuthView from "./components/AuthView.jsx";
import Dashboard from "./components/Dashboard.jsx";
import Products from "./components/Products.jsx";
import { apiRequest, clearToken, getToken, setToken } from "./api.js";
import { translations } from "./i18n.js";

export default function App() {
  const [locale, setLocale] = useState(() => localStorage.getItem("locale") || "fr");
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem("user");
    return raw ? JSON.parse(raw) : null;
  });
  const [view, setView] = useState("dashboard");
  const [loading, setLoading] = useState(true);

  const t = useMemo(() => {
    return (key) => translations[locale][key] || key;
  }, [locale]);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    apiRequest("/api/auth/me")
      .then((data) => {
        setUser((prev) => {
          const next = { ...(prev || {}), ...data };
          localStorage.setItem("user", JSON.stringify(next));
          return next;
        });
      })
      .catch(() => {
        clearToken();
        localStorage.removeItem("user");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleAuth = (token, nextUser) => {
    setToken(token);
    localStorage.setItem("user", JSON.stringify(nextUser));
    setUser(nextUser);
  };

  const handleLogout = () => {
    clearToken();
    localStorage.removeItem("user");
    setUser(null);
    setView("dashboard");
  };

  const toggleLocale = () => {
    const next = locale === "fr" ? "en" : "fr";
    setLocale(next);
    localStorage.setItem("locale", next);
  };

  if (loading) {
    return <div className="splash">{t("loading")}</div>;
  }

  if (!user) {
    return <AuthView onAuth={handleAuth} t={t} />;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="logo">QR</div>
          <div>
            <p className="eyebrow">{t("appName")}</p>
            <h1>Studio</h1>
          </div>
        </div>

        <nav className="nav">
          <button className={view === "dashboard" ? "nav-link active" : "nav-link"} onClick={() => setView("dashboard")}>
            {t("dashboard")}
          </button>
          <button className={view === "products" ? "nav-link active" : "nav-link"} onClick={() => setView("products")}>
            {t("products")}
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <strong>{user.name || user.email}</strong>
            <p className="muted">{user.email}</p>
            <p className="muted">{t("role")}: {user.role}</p>
          </div>
          <button className="btn ghost" onClick={toggleLocale}>
            {t("language")}: {locale.toUpperCase()}
          </button>
          <button className="btn danger" onClick={handleLogout}>
            {t("logout")}
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">{t("welcome")}</p>
            <h2>{user.name || user.email}</h2>
          </div>
          <div className="topbar-actions">
            <button className="btn ghost" onClick={toggleLocale}>
              {t("language")}: {locale.toUpperCase()}
            </button>
            <button className="btn outline" onClick={handleLogout}>
              {t("logout")}
            </button>
          </div>
        </header>

        {view === "dashboard" && <Dashboard t={t} />}
        {view === "products" && <Products t={t} />}
      </main>
    </div>
  );
}
