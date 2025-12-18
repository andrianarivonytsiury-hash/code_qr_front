import { useEffect, useState } from "react";
import { apiRequest } from "../api.js";

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value || 0);
}

export default function Dashboard({ t }) {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadSummary = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/dashboard/summary");
      setSummary(data);
    } catch (err) {
      setError(err.message || "Request failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  if (loading) {
    return (
      <div className="page">
        <div className="card">{t("loading")}</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <div className="alert danger">{error}</div>
        <button className="btn ghost" onClick={loadSummary}>
          {t("refresh")}
        </button>
      </div>
    );
  }

  const stats = [
    {
      label: t("totalProducts"),
      value: formatNumber(summary.totalProducts),
      tone: "accent"
    },
    {
      label: t("totalStock"),
      value: formatNumber(summary.totalStock),
      tone: "accent-2"
    },
    {
      label: t("totalValue"),
      value: `${formatNumber(summary.totalValue)} ${t("priceCurrency")}`,
      tone: "accent"
    },
    {
      label: t("lowStock"),
      value: formatNumber(summary.lowStockCount),
      tone: "danger"
    }
  ];

  const chartData = [
    { label: t("totalProducts"), value: summary.totalProducts },
    { label: t("totalStock"), value: summary.totalStock },
    { label: t("totalValue"), value: summary.totalValue },
    { label: t("lowStock"), value: summary.lowStockCount }
  ];

  const maxValue = Math.max(1, ...chartData.map((item) => item.value || 0));

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">{t("dashboard")}</p>
          <h2>{t("statsTitle")}</h2>
        </div>
        <button className="btn ghost" onClick={loadSummary}>
          {t("refresh")}
        </button>
      </div>

      <div className="grid stats-grid">
        {stats.map((stat, index) => (
          <div className={`card stat-card ${stat.tone}`} key={stat.label} style={{ "--delay": `${index * 0.08}s` }}>
            <p className="muted">{stat.label}</p>
            <h3>{stat.value}</h3>
          </div>
        ))}
      </div>

      <div className="grid dashboard-grid">
        <div className="card chart-card">
          <div className="card-header">
            <h3>{t("totalStock")}</h3>
            <span className="muted">{t("statsTitle")}</span>
          </div>
          <div className="chart">
            {chartData.map((item) => {
              const width = Math.max(8, (item.value / maxValue) * 100);
              return (
                <div className="bar" key={item.label} style={{ "--value": `${width}%` }}>
                  <span>{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card alerts-card">
          <div className="card-header">
            <h3>{t("alertLowStock")}</h3>
            <span className="muted">{t("lowStockHint")}</span>
          </div>
          {summary.lowStockProducts.length === 0 ? (
            <p className="muted">{t("noAlerts")}</p>
          ) : (
            <div className="list">
              {summary.lowStockProducts.map((item) => (
                <div className="list-item" key={item.id}>
                  <div>
                    <strong>{item.name}</strong>
                    <p className="muted">
                      {t("quantityLabel")}: {item.quantity}
                    </p>
                  </div>
                  <span className="chip danger">{t("lowStock")}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
