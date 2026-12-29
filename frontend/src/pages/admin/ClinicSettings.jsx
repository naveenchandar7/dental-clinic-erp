import { useEffect, useState } from "react";
import { Save, X } from "lucide-react";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "../shared/ErpModule.css";

function ClinicSettings() {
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
          <span className="erp-subtitle">Configure clinic identity, contact details, currency, and scheduling preferences.</span>
        </div>
      </div>

      {success && <div className="erp-alert erp-alert-success"><span>{success}</span><button className="erp-modal-close" onClick={() => setSuccess("")}><X size={16} /></button></div>}
      {error && <div className="erp-alert erp-alert-error"><span>{error}</span><button className="erp-modal-close" onClick={() => setError("")}><X size={16} /></button></div>}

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
    </section>
  );
}

export default ClinicSettings;
