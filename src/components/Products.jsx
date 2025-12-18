import { useEffect, useMemo, useState } from "react";
import { API_URL, apiRequest, getToken } from "../api.js";

const initialForm = {
  name: "",
  description: "",
  price: "",
  sku: "",
  quantity: "",
  lowStockThreshold: ""
};

export default function Products({ t }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState(initialForm);
  const [qrView, setQrView] = useState(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProducts = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/api/products");
      setItems(data);
    } catch (err) {
      setError(err.message || "Request failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleChange = (event, setter) => {
    const { name, value } = event.target;
    setter((prev) => ({ ...prev, [name]: value }));
  };

  const parseForm = (source) => ({
    name: source.name,
    description: source.description,
    price: Number(source.price || 0),
    sku: source.sku,
    quantity: Number(source.quantity || 0),
    lowStockThreshold: Number(source.lowStockThreshold || 0)
  });

  const handleCreate = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const payload = parseForm(form);
      const created = await apiRequest("/api/products", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      setItems((prev) => [created, ...prev]);
      setForm(initialForm);
    } catch (err) {
      setError(err.message || "Request failed");
    }
  };

  const startEdit = (product) => {
    setEditingId(product._id);
    setEditForm({
      name: product.name || "",
      description: product.description || "",
      price: product.price ?? "",
      sku: product.sku || "",
      quantity: product.quantity ?? "",
      lowStockThreshold: product.lowStockThreshold ?? ""
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditForm(initialForm);
  };

  const handleUpdate = async (event) => {
    event.preventDefault();
    setError("");
    try {
      const payload = parseForm(editForm);
      const updated = await apiRequest(`/api/products/${editingId}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      setItems((prev) => prev.map((item) => (item._id === editingId ? updated : item)));
      cancelEdit();
    } catch (err) {
      setError(err.message || "Request failed");
    }
  };

  const handleDelete = async (productId) => {
    setError("");
    try {
      await apiRequest(`/api/products/${productId}`, { method: "DELETE" });
      setItems((prev) => prev.filter((item) => item._id !== productId));
    } catch (err) {
      setError(err.message || "Request failed");
    }
  };

  const adjustStock = async (productId, delta) => {
    setError("");
    try {
      const updated = await apiRequest(`/api/products/${productId}/stock`, {
        method: "POST",
        body: JSON.stringify({ delta })
      });
      setItems((prev) => prev.map((item) => (item._id === productId ? updated : item)));
    } catch (err) {
      setError(err.message || "Request failed");
    }
  };

  const showQr = async (productId, productName) => {
    setError("");
    try {
      const data = await apiRequest(`/api/products/${productId}/qr`);
      setQrView({ name: productName, dataUrl: data.dataUrl });
    } catch (err) {
      setError(err.message || "Request failed");
    }
  };

  const handleExport = async () => {
    setError("");
    try {
      const token = getToken();
      const response = await fetch(`${API_URL}/api/export/products.csv`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error("Export failed");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "products.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || "Request failed");
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        (item.sku || "").toLowerCase().includes(search.toLowerCase());
      const isLow = item.quantity <= item.lowStockThreshold;
      const matchesFilter = filter === "all" || (filter === "low" && isLow);
      return matchesSearch && matchesFilter;
    });
  }, [items, search, filter]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow">{t("products")}</p>
          <h2>{t("productsTitle")}</h2>
        </div>
        <div className="header-actions">
          <button className="btn ghost" onClick={loadProducts}>
            {t("refresh")}
          </button>
          <button className="btn outline" onClick={handleExport}>
            {t("exportCsv")}
          </button>
        </div>
      </div>

      {error && <div className="alert danger">{error}</div>}

      <div className="grid products-grid">
        <div className="card form-card">
          <div className="card-header">
            <h3>{t("createProduct")}</h3>
            <span className="muted">{t("createHint")}</span>
          </div>
          <form className="form" onSubmit={handleCreate}>
            <div className="form-row">
              <label>
                <span>{t("nameLabel")}</span>
                <input name="name" value={form.name} onChange={(event) => handleChange(event, setForm)} required />
              </label>
              <label>
                <span>{t("skuLabel")}</span>
                <input name="sku" value={form.sku} onChange={(event) => handleChange(event, setForm)} />
              </label>
            </div>
            <label>
              <span>{t("descriptionLabel")}</span>
              <textarea
                name="description"
                rows="3"
                value={form.description}
                onChange={(event) => handleChange(event, setForm)}
              />
            </label>
            <div className="form-row">
              <label>
                <span>{t("priceLabel")}</span>
                <input
                  name="price"
                  type="number"
                  step="0.01"
                  value={form.price}
                  onChange={(event) => handleChange(event, setForm)}
                />
              </label>
              <label>
                <span>{t("quantityLabel")}</span>
                <input
                  name="quantity"
                  type="number"
                  value={form.quantity}
                  onChange={(event) => handleChange(event, setForm)}
                />
              </label>
            </div>
            <label>
              <span>{t("thresholdLabel")}</span>
              <input
                name="lowStockThreshold"
                type="number"
                value={form.lowStockThreshold}
                onChange={(event) => handleChange(event, setForm)}
              />
            </label>
            <button className="btn primary" type="submit">
              {t("createButton")}
            </button>
          </form>
        </div>

        <div className="card list-card">
          <div className="list-header">
            <div className="search">
              <span>{t("searchLabel")}</span>
              <input value={search} onChange={(event) => setSearch(event.target.value)} />
            </div>
            <div className="filters">
              <button className={filter === "all" ? "chip active" : "chip"} onClick={() => setFilter("all")}>
                {t("filterAll")}
              </button>
              <button className={filter === "low" ? "chip active" : "chip"} onClick={() => setFilter("low")}>
                {t("filterLow")}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="muted">{t("loading")}</div>
          ) : filteredItems.length === 0 ? (
            <div className="muted">{t("emptyProducts")}</div>
          ) : (
            <div className="list">
              {filteredItems.map((product) => {
                const lowStock = product.quantity <= product.lowStockThreshold;
                const isEditing = editingId === product._id;

                return (
                  <div className="list-item" key={product._id}>
                    <div className="product-main">
                      <div className="product-title">
                        <strong>{product.name}</strong>
                        {lowStock && <span className="chip danger">{t("lowStock")}</span>}
                      </div>
                      <p className="muted">{product.description || "-"}</p>
                      <div className="meta">
                        <span>{t("skuLabel")}: {product.sku || "-"}</span>
                        <span>{t("priceLabel")}: {product.price} {t("priceCurrency")}</span>
                        <span>{t("quantityLabel")}: {product.quantity}</span>
                        <span>{t("thresholdLabel")}: {product.lowStockThreshold}</span>
                      </div>
                    </div>

                    <div className="product-actions">
                      <div className="stock-actions">
                        <button className="btn ghost" onClick={() => adjustStock(product._id, 1)}>
                          +1
                        </button>
                        <button className="btn ghost" onClick={() => adjustStock(product._id, -1)}>
                          -1
                        </button>
                      </div>
                      <div className="action-buttons">
                        <button className="btn outline" onClick={() => showQr(product._id, product.name)}>
                          {t("showQr")}
                        </button>
                        <button className="btn ghost" onClick={() => startEdit(product)}>
                          {t("edit")}
                        </button>
                        <button className="btn danger" onClick={() => handleDelete(product._id)}>
                          {t("delete")}
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <form className="inline-form" onSubmit={handleUpdate}>
                        <div className="form-row">
                          <input
                            name="name"
                            placeholder={t("nameLabel")}
                            value={editForm.name}
                            onChange={(event) => handleChange(event, setEditForm)}
                          />
                          <input
                            name="sku"
                            placeholder={t("skuLabel")}
                            value={editForm.sku}
                            onChange={(event) => handleChange(event, setEditForm)}
                          />
                        </div>
                        <div className="form-row">
                          <input
                            name="price"
                            type="number"
                            step="0.01"
                            placeholder={t("priceLabel")}
                            value={editForm.price}
                            onChange={(event) => handleChange(event, setEditForm)}
                          />
                          <input
                            name="quantity"
                            type="number"
                            placeholder={t("quantityLabel")}
                            value={editForm.quantity}
                            onChange={(event) => handleChange(event, setEditForm)}
                          />
                        </div>
                        <div className="form-row">
                          <input
                            name="lowStockThreshold"
                            type="number"
                            placeholder={t("thresholdLabel")}
                            value={editForm.lowStockThreshold}
                            onChange={(event) => handleChange(event, setEditForm)}
                          />
                          <input
                            name="description"
                            placeholder={t("descriptionLabel")}
                            value={editForm.description}
                            onChange={(event) => handleChange(event, setEditForm)}
                          />
                        </div>
                        <div className="inline-actions">
                          <button className="btn primary" type="submit">
                            {t("updateButton")}
                          </button>
                          <button className="btn ghost" type="button" onClick={cancelEdit}>
                            {t("cancelButton")}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {qrView && (
        <div className="modal">
          <div className="modal-content">
            <div className="modal-header">
              <h3>{t("qrTitle")}</h3>
              <button className="btn ghost" onClick={() => setQrView(null)}>
                {t("close")}
              </button>
            </div>
            <p className="muted">{qrView.name}</p>
            <div className="qr-box">
              <img src={qrView.dataUrl} alt="QR" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
