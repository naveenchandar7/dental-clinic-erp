import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, Plus, Search, Pencil, CheckCircle2, AlertTriangle, X } from "lucide-react";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "../shared/ErpModule.css";

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

async function apiRequest(path, options = {}) {
  const res = await authenticatedFetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.detail || data.message || data.error || `Request failed (${res.status})`);
    err.fieldErrors = data.fieldErrors || {};
    throw err;
  }
  return data;
}

function FollowUpManagement() {
  const [followUps, setFollowUps] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [filterMode, setFilterMode] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ patientId: "", followUpDate: today(), reason: "", notes: "", status: "SCHEDULED" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchAll = useCallback(async () => {
    const [fups, pats] = await Promise.all([
      apiRequest("/api/doctor/follow-ups"),
      apiRequest("/api/doctor/patients"),
    ]);
    return { fups, pats: pats.filter((p) => p.status === "Active") };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchAll()
      .then((res) => {
        if (cancelled) return;
        setFollowUps(res.fups);
        setPatients(res.pats);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [fetchAll]);

  const reload = async () => {
    setLoading(true);
    try {
      const res = await fetchAll();
      setFollowUps(res.fups);
      setPatients(res.pats);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return followUps.filter((f) => {
      if (filterMode === "UPCOMING" && (f.status !== "SCHEDULED" || f.overdue)) return false;
      if (filterMode === "OVERDUE" && !f.overdue) return false;
      if (filterMode === "COMPLETED" && f.status !== "COMPLETED") return false;
      if (!term) return true;
      return f.followUpId.toLowerCase().includes(term)
        || f.patientName.toLowerCase().includes(term)
        || f.reason.toLowerCase().includes(term);
    });
  }, [followUps, search, filterMode]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ patientId: "", followUpDate: today(), reason: "", notes: "", status: "SCHEDULED" });
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEdit = (f) => {
    setEditingId(f.followUpId);
    setForm({
      patientId: f.patientId,
      followUpDate: f.followUpDate,
      reason: f.reason,
      notes: f.notes || "",
      status: f.status,
    });
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.patientId) errs.patientId = "Please select a patient";
    if (!form.followUpDate) errs.followUpDate = "Follow-up date is required";
    if (!form.reason.trim()) errs.reason = "Reason is required";
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }

    setSaving(true);
    setFieldErrors({});
    try {
      if (editingId) {
        await apiRequest(`/api/doctor/follow-ups/${editingId}`, { method: "PUT", body: JSON.stringify(form) });
        setSuccess(`Follow-up ${editingId} updated.`);
      } else {
        const created = await apiRequest("/api/doctor/follow-ups", { method: "POST", body: JSON.stringify(form) });
        setSuccess(`Follow-up ${created.followUpId} scheduled.`);
      }
      setModalOpen(false);
      await reload();
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="erp-page">
      <div className="erp-heading">
        <div>
          <p className="erp-eyebrow">CLINICAL CARE</p>
          <h1>Patient Follow-ups</h1>
          <span className="erp-subtitle">Schedule and track your upcoming, overdue, and completed patient reviews.</span>
        </div>
        <button className="erp-btn-primary" onClick={openCreate}>
          <Plus size={18} /> Schedule Follow-up
        </button>
      </div>

      {success && <div className="erp-alert erp-alert-success"><span>{success}</span><button className="erp-modal-close" onClick={() => setSuccess("")}><X size={16} /></button></div>}
      {error && <div className="erp-alert erp-alert-error"><span>{error}</span><button className="erp-modal-close" onClick={() => setError("")}><X size={16} /></button></div>}

      <div className="erp-stats">
        <article className="erp-stat-card">
          <CalendarClock size={24} />
          <span>Upcoming</span>
          <strong>{followUps.filter((f) => f.status === "SCHEDULED" && !f.overdue).length}</strong>
        </article>
        <article className="erp-stat-card">
          <AlertTriangle size={24} />
          <span>Overdue</span>
          <strong>{followUps.filter((f) => f.overdue).length}</strong>
        </article>
        <article className="erp-stat-card">
          <CheckCircle2 size={24} />
          <span>Completed</span>
          <strong>{followUps.filter((f) => f.status === "COMPLETED").length}</strong>
        </article>
      </div>

      <div className="erp-tabs">
        {["ALL", "UPCOMING", "OVERDUE", "COMPLETED"].map((mode) => (
          <button key={mode} className={`erp-tab ${filterMode === mode ? "active" : ""}`} onClick={() => setFilterMode(mode)}>
            {mode.charAt(0) + mode.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      <div className="erp-card">
        <div className="erp-toolbar">
          <div className="erp-search">
            <Search size={16} />
            <input placeholder="Search follow-up ID, patient, or reason..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <div className="erp-empty">Loading follow-ups...</div>
        ) : filtered.length === 0 ? (
          <div className="erp-empty">No follow-up records found.</div>
        ) : (
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead>
                <tr><th>ID</th><th>Patient</th><th>Follow-up Date</th><th>Reason</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filtered.map((f) => (
                  <tr key={f.followUpId}>
                    <td><strong>{f.followUpId}</strong></td>
                    <td>{f.patientName} <small style={{ color: "#78899a" }}>({f.patientId})</small></td>
                    <td>{f.followUpDate}</td>
                    <td>{f.reason}</td>
                    <td>
                      {f.overdue ? (
                        <span className="erp-badge erp-badge-danger">Overdue</span>
                      ) : f.status === "COMPLETED" ? (
                        <span className="erp-badge erp-badge-success">Completed</span>
                      ) : f.status === "CANCELLED" ? (
                        <span className="erp-badge erp-badge-neutral">Cancelled</span>
                      ) : (
                        <span className="erp-badge erp-badge-info">Scheduled</span>
                      )}
                    </td>
                    <td>
                      <button className="erp-btn-sm" onClick={() => openEdit(f)}>
                        <Pencil size={14} /> Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="erp-modal-backdrop">
          <div className="erp-modal">
            <header>
              <div><p className="erp-eyebrow">{editingId ? `EDIT ${editingId}` : "NEW FOLLOW-UP"}</p><h2>{editingId ? "Update Follow-up" : "Schedule Follow-up"}</h2></div>
              <button className="erp-modal-close" onClick={() => setModalOpen(false)}><X size={20} /></button>
            </header>
            <form noValidate onSubmit={handleSave}>
              <div className="erp-modal-body">
                <div className="erp-form-grid">
                  <div className="erp-field">
                    <label>Patient *</label>
                    <select value={form.patientId} disabled={Boolean(editingId)} aria-invalid={!!fieldErrors.patientId} onChange={(e) => { setForm({ ...form, patientId: e.target.value }); setFieldErrors((p) => ({ ...p, patientId: "" })); }}>
                      <option value="">Select patient</option>
                      {patients.map((p) => (
                        <option key={p.patientId} value={p.patientId}>{p.fullName} ({p.patientId})</option>
                      ))}
                    </select>
                    {fieldErrors.patientId && <span className="erp-field-error">{fieldErrors.patientId}</span>}
                  </div>
                  <div className="erp-field">
                    <label>Follow-up Date *</label>
                    <input type="date" value={form.followUpDate} aria-invalid={!!fieldErrors.followUpDate} onChange={(e) => { setForm({ ...form, followUpDate: e.target.value }); setFieldErrors((p) => ({ ...p, followUpDate: "" })); }} />
                    {fieldErrors.followUpDate && <span className="erp-field-error">{fieldErrors.followUpDate}</span>}
                  </div>
                  <div className="erp-field erp-field-full">
                    <label>Reason *</label>
                    <input value={form.reason} aria-invalid={!!fieldErrors.reason} onChange={(e) => { setForm({ ...form, reason: e.target.value }); setFieldErrors((p) => ({ ...p, reason: "" })); }} placeholder="e.g., Post-root canal review" />
                    {fieldErrors.reason && <span className="erp-field-error">{fieldErrors.reason}</span>}
                  </div>
                  {editingId && (
                    <div className="erp-field">
                      <label>Status</label>
                      <select value={form.status} aria-invalid={!!fieldErrors.status} onChange={(e) => { setForm({ ...form, status: e.target.value }); setFieldErrors((p) => ({ ...p, status: "" })); }}>
                        <option value="SCHEDULED">Scheduled</option>
                        <option value="COMPLETED">Completed</option>
                        <option value="CANCELLED">Cancelled</option>
                      </select>
                      {fieldErrors.status && <span className="erp-field-error">{fieldErrors.status}</span>}
                    </div>
                  )}
                  <div className="erp-field erp-field-full">
                    <label>Clinical Notes</label>
                    <textarea rows="3" value={form.notes} aria-invalid={!!fieldErrors.notes} onChange={(e) => { setForm({ ...form, notes: e.target.value }); setFieldErrors((p) => ({ ...p, notes: "" })); }} placeholder="Instructions or observations..." />
                    {fieldErrors.notes && <span className="erp-field-error">{fieldErrors.notes}</span>}
                  </div>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="erp-btn-primary" disabled={saving}>{saving ? "Saving..." : "Save Follow-up"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default FollowUpManagement;
