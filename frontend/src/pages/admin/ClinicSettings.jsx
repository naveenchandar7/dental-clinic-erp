import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Save, X, Plus, Pencil, Power, Search, Tags, ClipboardList } from "lucide-react";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "../shared/ErpModule.css";

const CATEGORIES = [
  "Consultation",
  "Preventive",
  "Restorative",
  "Endodontics",
  "Orthodontics",
  "Prosthodontics",
  "Diagnostics",
];

const emptyServiceForm = {
  serviceCode: "",
  serviceName: "",
  category: "Restorative",
  defaultPrice: "",
};

function ClinicSettings() {
  const [activeTab, setActiveTab] = useState("preferences");
  const [form, setForm] = useState({
    clinicName: "",
    tagline: "",
    phone: "",
    email: "",
    address: "",
    currencyCode: "INR",
    currencySymbol: "₹",
    defaultTaxRate: "0",
    appointmentSlotMinutes: "30",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  // Service Price Catalog state
  const [services, setServices] = useState([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [serviceSearch, setServiceSearch] = useState("");
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [serviceForm, setServiceForm] = useState(emptyServiceForm);
  const [serviceErrors, setServiceErrors] = useState({});
  const [serviceApiError, setServiceApiError] = useState("");
  const [serviceSaving, setServiceSaving] = useState(false);

  const loadServices = useCallback(async () => {
    setServicesLoading(true);
    try {
      const res = await authenticatedFetch(`${API_URL}/api/admin/services`);
      const json = await res.json().catch(() => []);
      if (!res.ok) throw new Error(json.detail || json.message || "Failed to load service catalog");
      setServices(Array.isArray(json) ? json : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setServicesLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await authenticatedFetch(`${API_URL}/api/admin/services`);
        const json = await res.json().catch(() => []);
        if (!res.ok) throw new Error(json.detail || json.message || "Failed to load service catalog");
        if (active) setServices(Array.isArray(json) ? json : []);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setServicesLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    if (!q) return services;
    return services.filter((s) =>
      [s.serviceCode, s.serviceName, s.category].some((v) => (v || "").toLowerCase().includes(q))
    );
  }, [services, serviceSearch]);

  const openAddService = () => {
    setEditingService(null);
    setServiceForm(emptyServiceForm);
    setServiceErrors({});
    setServiceApiError("");
    setServiceModalOpen(true);
  };

  const openEditService = (svc) => {
    setEditingService(svc);
    setServiceForm({
      serviceCode: svc.serviceCode || "",
      serviceName: svc.serviceName || "",
      category: svc.category || "Restorative",
      defaultPrice: String(svc.defaultPrice ?? ""),
    });
    setServiceErrors({});
    setServiceApiError("");
    setServiceModalOpen(true);
  };

  const handleSaveService = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!serviceForm.serviceName.trim()) errs.serviceName = "Service name is required";
    if (!serviceForm.category.trim()) errs.category = "Category is required";
    const price = Number(serviceForm.defaultPrice);
    if (serviceForm.defaultPrice === "" || Number.isNaN(price) || price < 0) {
      errs.defaultPrice = "Enter a valid non-negative price";
    }
    if (Object.keys(errs).length) {
      setServiceErrors(errs);
      return;
    }

    setServiceSaving(true);
    setServiceErrors({});
    setServiceApiError("");
    try {
      const url = editingService
        ? `${API_URL}/api/admin/services/${editingService.id}`
        : `${API_URL}/api/admin/services`;
      const res = await authenticatedFetch(url, {
        method: editingService ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceCode: serviceForm.serviceCode.trim(),
          serviceName: serviceForm.serviceName.trim(),
          category: serviceForm.category,
          defaultPrice: price,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setServiceErrors(json.fieldErrors || {});
        throw new Error(json.detail || json.message || "Failed to save service");
      }
      setServiceModalOpen(false);
      setSuccess(editingService ? `Updated ${json.serviceName}.` : `Added ${json.serviceName} to catalog.`);
      await loadServices();
    } catch (err) {
      setServiceApiError(err.message);
    } finally {
      setServiceSaving(false);
    }
  };

  const toggleServiceStatus = async (svc) => {
    try {
      const res = await authenticatedFetch(`${API_URL}/api/admin/services/${svc.id}/status?active=${!svc.active}`, {
        method: "PATCH",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.detail || json.message || "Failed to update service status");
      setSuccess(`${json.serviceName} marked ${json.active ? "Active" : "Inactive"}.`);
      await loadServices();
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    let cancelled = false;
    authenticatedFetch(`${API_URL}/api/admin/settings`)
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.detail || json.message || "Failed to load settings");
        return json;
      })
      .then((json) => {
        if (cancelled) return;
        setForm({
          clinicName: json.clinicName || "",
          tagline: json.tagline || "",
          phone: json.phone || "",
          email: json.email || "",
          address: json.address || "",
          currencyCode: json.currencyCode || "INR",
          currencySymbol: json.currencySymbol || "₹",
          defaultTaxRate: String(json.defaultTaxRate ?? 0),
          appointmentSlotMinutes: String(json.appointmentSlotMinutes ?? 30),
        });
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.clinicName.trim()) errs.clinicName = "Clinic name is required";
    if (form.phone.trim() && !/^[6-9][0-9]{9}$/.test(form.phone.trim())) errs.phone = "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9";
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = "Enter a valid email address";
    if (!form.currencyCode.trim()) errs.currencyCode = "Currency code is required";
    if (!form.currencySymbol.trim()) errs.currencySymbol = "Currency symbol is required";
    const tax = Number(form.defaultTaxRate);
    if (Number.isNaN(tax) || tax < 0 || tax > 100) errs.defaultTaxRate = "Tax rate must be between 0 and 100";
    const slot = Number(form.appointmentSlotMinutes);
    if (!Number.isInteger(slot) || slot < 10 || slot > 120) errs.appointmentSlotMinutes = "Slot duration must be between 10 and 120 minutes";
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }

    setSaving(true);
    setFieldErrors({});
    try {
      const res = await authenticatedFetch(`${API_URL}/api/admin/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          defaultTaxRate: Number(form.defaultTaxRate || 0),
          appointmentSlotMinutes: Number(form.appointmentSlotMinutes || 30),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFieldErrors(json.fieldErrors || {});
        throw new Error(json.detail || json.message || "Failed to save settings");
      }
      setSuccess("Clinic settings saved successfully.");
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="erp-page">
      <div className="erp-heading">
        <div>
          <p className="erp-eyebrow">ADMINISTRATION</p>
          <h1>Clinic Settings</h1>
          <span className="erp-subtitle">Configure clinic identity, tax rate, scheduling preferences, and standard procedure prices.</span>
        </div>
        <div className="erp-actions-row">
          <button
            type="button"
            className={activeTab === "preferences" ? "erp-btn-primary" : "erp-btn-secondary"}
            onClick={() => setActiveTab("preferences")}
          >
            Clinic Preferences
          </button>
          <button
            type="button"
            className={activeTab === "catalog" ? "erp-btn-primary" : "erp-btn-secondary"}
            onClick={() => setActiveTab("catalog")}
          >
            <Tags size={16} /> Service Price Catalog ({services.length})
          </button>
          <Link to="/admin/audit-logs" className="erp-btn-secondary" style={{ textDecoration: "none" }}>
            <ClipboardList size={16} /> Audit Logs
          </Link>
        </div>
      </div>

      {success && <div className="erp-alert erp-alert-success"><span>{success}</span><button className="erp-modal-close" onClick={() => setSuccess("")}><X size={16} /></button></div>}
      {error && <div className="erp-alert erp-alert-error"><span>{error}</span><button className="erp-modal-close" onClick={() => setError("")}><X size={16} /></button></div>}

      {activeTab === "preferences" ? (
      <div className="erp-card" style={{ maxWidth: 820 }}>
        <div className="erp-card-header"><h3>General & Clinic Preferences</h3></div>
        {loading ? (
          <div className="erp-empty">Loading clinic settings...</div>
        ) : (
          <form noValidate onSubmit={handleSave} style={{ padding: 24 }}>
            <div className="erp-form-grid">
              <div className="erp-field">
                <label>Clinic Name *</label>
                <input value={form.clinicName} aria-invalid={!!fieldErrors.clinicName} onChange={(e) => { setForm({ ...form, clinicName: e.target.value }); setFieldErrors((p) => ({ ...p, clinicName: "" })); }} />
                {fieldErrors.clinicName && <span className="erp-field-error">{fieldErrors.clinicName}</span>}
              </div>
              <div className="erp-field">
                <label>Tagline</label>
                <input value={form.tagline} aria-invalid={!!fieldErrors.tagline} onChange={(e) => { setForm({ ...form, tagline: e.target.value }); setFieldErrors((p) => ({ ...p, tagline: "" })); }} />
                {fieldErrors.tagline && <span className="erp-field-error">{fieldErrors.tagline}</span>}
              </div>
              <div className="erp-field">
                <label>Phone</label>
                <input value={form.phone} aria-invalid={!!fieldErrors.phone} onChange={(e) => { setForm({ ...form, phone: e.target.value }); setFieldErrors((p) => ({ ...p, phone: "" })); }} />
                {fieldErrors.phone && <span className="erp-field-error">{fieldErrors.phone}</span>}
              </div>
              <div className="erp-field">
                <label>Email</label>
                <input type="email" value={form.email} aria-invalid={!!fieldErrors.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setFieldErrors((p) => ({ ...p, email: "" })); }} />
                {fieldErrors.email && <span className="erp-field-error">{fieldErrors.email}</span>}
              </div>
              <div className="erp-field erp-field-full">
                <label>Clinic Address</label>
                <textarea rows="2" value={form.address} aria-invalid={!!fieldErrors.address} onChange={(e) => { setForm({ ...form, address: e.target.value }); setFieldErrors((p) => ({ ...p, address: "" })); }} />
                {fieldErrors.address && <span className="erp-field-error">{fieldErrors.address}</span>}
              </div>
              <div className="erp-field">
                <label>Currency Code *</label>
                <input value={form.currencyCode} aria-invalid={!!fieldErrors.currencyCode} onChange={(e) => { setForm({ ...form, currencyCode: e.target.value }); setFieldErrors((p) => ({ ...p, currencyCode: "" })); }} />
                {fieldErrors.currencyCode && <span className="erp-field-error">{fieldErrors.currencyCode}</span>}
              </div>
              <div className="erp-field">
                <label>Currency Symbol *</label>
                <input value={form.currencySymbol} aria-invalid={!!fieldErrors.currencySymbol} onChange={(e) => { setForm({ ...form, currencySymbol: e.target.value }); setFieldErrors((p) => ({ ...p, currencySymbol: "" })); }} />
                {fieldErrors.currencySymbol && <span className="erp-field-error">{fieldErrors.currencySymbol}</span>}
              </div>
              <div className="erp-field">
                <label>Default Tax Rate (%)</label>
                <input type="number" step="0.01" min="0" max="100" value={form.defaultTaxRate} aria-invalid={!!fieldErrors.defaultTaxRate} onChange={(e) => { setForm({ ...form, defaultTaxRate: e.target.value }); setFieldErrors((p) => ({ ...p, defaultTaxRate: "" })); }} />
                {fieldErrors.defaultTaxRate && <span className="erp-field-error">{fieldErrors.defaultTaxRate}</span>}
              </div>
              <div className="erp-field">
                <label>Appointment Slot Duration (minutes)</label>
                <input type="number" min="10" max="120" value={form.appointmentSlotMinutes} aria-invalid={!!fieldErrors.appointmentSlotMinutes} onChange={(e) => { setForm({ ...form, appointmentSlotMinutes: e.target.value }); setFieldErrors((p) => ({ ...p, appointmentSlotMinutes: "" })); }} />
                {fieldErrors.appointmentSlotMinutes && <span className="erp-field-error">{fieldErrors.appointmentSlotMinutes}</span>}
              </div>
            </div>
            <div style={{ marginTop: 20, display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" className="erp-btn-primary" disabled={saving}>
                <Save size={16} /> {saving ? "Saving..." : "Save Settings"}
              </button>
            </div>
          </form>
        )}
      </div>
      ) : (
        <div className="erp-card">
          <div className="erp-toolbar">
            <div className="erp-search">
              <Search size={16} />
              <input
                placeholder="Search service name, code, or category..."
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
              />
            </div>
            <button type="button" className="erp-btn-primary" onClick={openAddService}>
              <Plus size={16} /> Add Service
            </button>
          </div>
          {servicesLoading ? (
            <div className="erp-empty">Loading service price catalog...</div>
          ) : filteredServices.length === 0 ? (
            <div className="erp-empty">No clinic services found.</div>
          ) : (
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Service / Procedure</th>
                    <th>Category</th>
                    <th>Default Fee (₹)</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredServices.map((svc) => (
                    <tr key={svc.id}>
                      <td><strong>{svc.serviceCode}</strong></td>
                      <td>{svc.serviceName}</td>
                      <td>{svc.category}</td>
                      <td><strong>₹{Number(svc.defaultPrice || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></td>
                      <td>
                        <span className={`erp-badge ${svc.active ? "erp-badge-success" : "erp-badge-neutral"}`}>
                          {svc.active ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td>
                        <div className="erp-actions-row">
                          <button type="button" className="erp-btn-sm" onClick={() => openEditService(svc)} title="Edit price or details">
                            <Pencil size={14} /> Edit
                          </button>
                          <button type="button" className="erp-btn-sm" onClick={() => toggleServiceStatus(svc)} title={svc.active ? "Deactivate" : "Activate"}>
                            <Power size={14} /> {svc.active ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {serviceModalOpen && (
        <div className="erp-modal-backdrop">
          <div className="erp-modal">
            <header>
              <div>
                <p className="erp-eyebrow">SERVICE PRICE CATALOG</p>
                <h2>{editingService ? "Edit Service" : "Add Clinic Service"}</h2>
              </div>
              <button type="button" className="erp-modal-close" onClick={() => setServiceModalOpen(false)}><X size={20} /></button>
            </header>
            <form noValidate onSubmit={handleSaveService}>
              <div className="erp-modal-body">
                {serviceApiError && (
                  <div className="erp-alert erp-alert-error" style={{ marginBottom: 14 }}>
                    <span>{serviceApiError}</span>
                  </div>
                )}
                <div className="erp-form-grid">
                  <div className="erp-field">
                    <label>Service / Procedure Name *</label>
                    <input
                      value={serviceForm.serviceName}
                      placeholder="e.g. Root Canal (RCT)"
                      onChange={(e) => { setServiceForm({ ...serviceForm, serviceName: e.target.value }); setServiceErrors((p) => ({ ...p, serviceName: "" })); }}
                    />
                    {serviceErrors.serviceName && <span className="erp-field-error">{serviceErrors.serviceName}</span>}
                  </div>
                  <div className="erp-field">
                    <label>Category *</label>
                    <select
                      value={serviceForm.category}
                      onChange={(e) => setServiceForm({ ...serviceForm, category: e.target.value })}
                    >
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="erp-field">
                    <label>Default Fee (₹) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="e.g. 1000"
                      value={serviceForm.defaultPrice}
                      onChange={(e) => { setServiceForm({ ...serviceForm, defaultPrice: e.target.value }); setServiceErrors((p) => ({ ...p, defaultPrice: "" })); }}
                    />
                    {serviceErrors.defaultPrice && <span className="erp-field-error">{serviceErrors.defaultPrice}</span>}
                  </div>
                  {!editingService && (
                    <div className="erp-field">
                      <label>Service Code (Optional)</label>
                      <input
                        value={serviceForm.serviceCode}
                        placeholder="Auto-generated if blank"
                        onChange={(e) => setServiceForm({ ...serviceForm, serviceCode: e.target.value })}
                      />
                    </div>
                  )}
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn-secondary" onClick={() => setServiceModalOpen(false)}>Cancel</button>
                <button type="submit" className="erp-btn-primary" disabled={serviceSaving}>
                  {serviceSaving ? "Saving..." : editingService ? "Save Changes" : "Add Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default ClinicSettings;
