import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock3, Plus, Search, Pencil, X, CheckCircle2, Ban } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "./AppointmentManagement.css";

const emptyForm = {
  patientId: "", doctorId: "", appointmentDate: "",
  startTime: "09:00", endTime: "09:30", reason: ""
};

async function request(path, options = {}) {
  const response = await authenticatedFetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const serverMessage = data.detail || data.message || data.error || data.title;
    const fallback = {
      400: "Please check the entered appointment details.",
      401: "Your session has expired. Please sign in again.",
      403: "Your account does not have permission for this action. Contact an administrator if you think this is incorrect.",
      404: "The requested appointment or related record could not be found.",
      409: "This appointment conflicts with an existing booking or its current status does not allow this change.",
      500: "A server error occurred. Please try again later."
    };
    const error = new Error(serverMessage || fallback[response.status] || "Unable to complete the request."); error.fieldErrors = data.fieldErrors || {}; throw error;
  }
  return data;
}

function formatTime12Hour(value) {
  if (!value) return "—";
  const [hour, minute] = value.split(":").map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return value;
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function localDateString() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

function Time12HourInput({ label, name, value, onChange, error }) {
  const [rawHour = "09", rawMinute = "00"] = (value || "09:00").split(":");
  const hour24 = Number(rawHour);
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = String(hour24 % 12 || 12).padStart(2, "0");
  const update = (h, m, ap) => {
    let h24 = Number(h) % 12;
    if (ap === "PM") h24 += 12;
    onChange({ target: { name, value: `${String(h24).padStart(2, "0")}:${m}` } });
  };
  return <label>{label} *
    <div className="appointment-time12">
      <select aria-label={`${label} hour`} value={hour12} onChange={e => update(e.target.value, rawMinute, period)}>
        {Array.from({length:12}, (_,i) => String(i+1).padStart(2,"0")).map(h => <option key={h}>{h}</option>)}
      </select>
      <span>:</span>
      <select aria-label={`${label} minute`} value={rawMinute} onChange={e => update(hour12, e.target.value, period)}>
        {Array.from({length:60}, (_,i) => String(i).padStart(2,"0")).map(m => <option key={m}>{m}</option>)}
      </select>
      <select aria-label={`${label} AM or PM`} value={period} onChange={e => update(hour12, rawMinute, e.target.value)}>
        <option>AM</option><option>PM</option>
      </select>
    </div>
    {error && <small className="appointment-field-error">{error}</small>}
  </label>;
}

function AppointmentManagement() {
  const { auth } = useAuth();
  const role = auth?.role || "";
  const base = role === "ADMIN" ? "/api/admin" : role === "DOCTOR" ? "/api/doctor" : "/api/reception";
  const readOnly = role === "DOCTOR";
  const [appointments, setAppointments] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState(""); const [fieldErrors, setFieldErrors] = useState({});
  const [toast, setToast] = useState(null);
  const [confirmAction, setConfirmAction] = useState(null);

  const loadReferenceData = useCallback(async () => {
    if (readOnly) return;

    const patientPath = role === "ADMIN" ? "/api/admin/patients" : "/api/reception/patients";
    const doctorPath = role === "ADMIN" ? "/api/admin/doctors" : "/api/reception/doctors";
    const [patientResult, doctorResult] = await Promise.allSettled([
      request(patientPath),
      request(doctorPath)
    ]);

    const errors = [];
    if (patientResult.status === "fulfilled") {
      setPatients(patientResult.value.filter((patient) => patient.status === "Active"));
    } else {
      errors.push(`Patient list: ${patientResult.reason?.message || "Unable to load patients."}`);
    }

    if (doctorResult.status === "fulfilled") {
      setDoctors(doctorResult.value.filter((doctor) => doctor.status === "Active"));
    } else {
      errors.push(`Doctor list: ${doctorResult.reason?.message || "Unable to load doctors."}`);
    }

    if (errors.length) {
      setToast({ type: "error", message: errors.join(" ") });
    }
  }, [readOnly, role]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const rows = await request(`${base}/appointments`);
      setAppointments(rows);
    } catch (e) {
      setError("");
      setToast({ type: "error", message: e.message || "Unable to load appointments." });
    } finally {
      setLoading(false);
    }
    await loadReferenceData();
  }, [base, loadReferenceData]);

  useEffect(() => { load(); }, [load]);

  const filtered = useMemo(() => appointments.filter((a) => {
    const term = search.trim().toLowerCase();
    const matchesSearch = !term || [a.appointmentId, a.patientName, a.patientId, a.doctorName, a.doctorId]
      .some((value) => String(value || "").toLowerCase().includes(term));
    return matchesSearch && (!dateFilter || a.appointmentDate === dateFilter)
      && (statusFilter === "ALL" || a.status === statusFilter);
  }), [appointments, search, dateFilter, statusFilter]);

  const showToast = (type, message) => setToast({ type, message });

  const openCreate = () => {
    setFormError("");
    setFieldErrors({});
    setEditing(null);
    setForm({ ...emptyForm, appointmentDate: localDateString() });
    setShowForm(true);
    loadReferenceData();
  };
  const openEdit = (a) => {
    setFormError("");
    setEditing(a);
    setForm({
      patientId: a.patientId, doctorId: a.doctorId, appointmentDate: a.appointmentDate,
      startTime: a.startTime, endTime: a.endTime, reason: a.reason || ""
    });
    setShowForm(true);
  };
  const updateField = (e) => { const { name, value } = e.target; setFormError(""); setFieldErrors(old => ({ ...old, [name]: "" })); setForm(old => ({ ...old, [name]: value })); };

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    const validation = {}; if (!form.patientId) validation.patientId = "Please select a patient."; if (!form.doctorId) validation.doctorId = "Please select a doctor."; if (!form.appointmentDate) validation.appointmentDate = "Please select an appointment date."; if (!form.startTime) validation.startTime = "Please select a start time."; if (!form.endTime) validation.endTime = "Please select an end time."; if (form.startTime && form.endTime && form.endTime <= form.startTime) validation.endTime = "End time must be later than start time."; if (Object.keys(validation).length) { setFieldErrors(validation); setSaving(false); return; } setFieldErrors({});
    try {
      const path = `${base}/appointments${editing ? `/${editing.appointmentId}` : ""}`;
      await request(path, {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify(form)
      });
      setShowForm(false);
      showToast("success", editing ? "Appointment rescheduled successfully." : "Appointment booked successfully.");
      await load();
    } catch (err) {
      if (err.fieldErrors && Object.keys(err.fieldErrors).length) { setFieldErrors(err.fieldErrors); setFormError(""); } else setFormError(err.message || "Unable to save appointment. Please check the details and try again.");
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (appointment, status) => {
    setConfirmAction({ appointment, status });
  };

  const confirmStatusChange = async () => {
    if (!confirmAction) return;
    const { appointment, status } = confirmAction;
    setConfirmAction(null);
    setError("");
    try {
      await request(`${base}/appointments/${appointment.appointmentId}/status`, {
        method: "PATCH", body: JSON.stringify({ status })
      });
      showToast("success", `Appointment ${appointment.appointmentId} updated to ${status.replace("_", " ")}.`);
      await load();
    } catch (err) {
      showToast("error", err.message || "Unable to update appointment.");
    }
  };

  return (
    <section className="appointment-management">
      <div className="appointment-heading">
        <div><p className="appointment-eyebrow">CLINIC OPERATIONS</p><h1>Appointment Management</h1>
          <p className="appointment-subtitle">{readOnly ? "View your scheduled patient appointments." : "Schedule and manage patient visits."}</p></div>
        {!readOnly && <button className="appointment-primary" onClick={openCreate}><Plus size={17}/> New Appointment</button>}
      </div>

      <div className="appointment-summary">
        <div><CalendarDays/><span>Total appointments</span><strong>{appointments.length}</strong></div>
        <div><Clock3/><span>Scheduled</span><strong>{appointments.filter(a => a.status === "SCHEDULED").length}</strong></div>
        <div><CheckCircle2/><span>Completed</span><strong>{appointments.filter(a => a.status === "COMPLETED").length}</strong></div>
      </div>
      <div className="appointment-list-card">
        <div className="appointment-toolbar">
          <div><h2>Appointments</h2><p>{filtered.length} record(s)</p></div>
          <label className="appointment-search"><Search size={16}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search patient, doctor or ID"/></label>
          <input aria-label="Filter by date" type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)}/>
          <select aria-label="Filter by status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
            <option value="ALL">All statuses</option><option value="SCHEDULED">Scheduled</option>
            <option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option><option value="NO_SHOW">No show</option>
          </select>
        </div>
        {loading ? <div className="appointment-empty">Loading appointments...</div> :
          filtered.length === 0 ? <div className="appointment-empty">No appointments found.</div> :
          <div className="appointment-table-wrap"><table className="appointment-table">
            <thead><tr><th>Appointment</th><th>Patient</th><th>Doctor</th><th>Date & Time</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>{filtered.map(a => <tr key={a.appointmentId}>
              <td><strong>{a.appointmentId}</strong><small>{a.reason || "General consultation"}</small></td>
              <td>{a.patientName}<small>{a.patientId}</small></td><td>{a.doctorName}<small>{a.doctorId}</small></td>
              <td>{a.appointmentDate}<small>{formatTime12Hour(a.startTime)} – {formatTime12Hour(a.endTime)}</small></td>
              <td><span className={`appointment-status status-${a.status.toLowerCase()}`}>{a.status.replace("_", " ")}</span></td>
              <td className="appointment-actions">
                {!readOnly && a.status === "SCHEDULED" && <>
                  <button title="Reschedule" onClick={() => openEdit(a)}><Pencil size={15}/></button>
                  <button title="Cancel" onClick={() => changeStatus(a, "CANCELLED")}><Ban size={15}/></button>
                  <button title="Mark completed" onClick={() => changeStatus(a, "COMPLETED")}><CheckCircle2 size={15}/></button>
                  <button title="Mark no-show" onClick={() => changeStatus(a, "NO_SHOW")}>No show</button>
                </>}
              </td>
            </tr>)}</tbody>
          </table></div>}
      </div>

      {showForm && <div className="appointment-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowForm(false)}>
        <section className="appointment-modal" role="dialog" aria-modal="true" aria-labelledby="appointment-form-title">
          <div className="appointment-modal-head"><div><p className="appointment-eyebrow">VISIT SCHEDULING</p><h2 id="appointment-form-title">{editing ? "Reschedule Appointment" : "Book Appointment"}</h2></div>
            <button className="appointment-close" onClick={() => setShowForm(false)} aria-label="Close"><X size={18}/></button></div>
          <form noValidate onSubmit={submit}>
            {formError && <div className="appointment-form-error" role="alert" aria-live="assertive">{formError}</div>}
            <label>Patient *
              <select name="patientId" required value={form.patientId} onChange={updateField} aria-invalid={!!fieldErrors.patientId}><option value="">Select patient</option>
                {patients.map(p => <option key={p.patientId} value={p.patientId}>{p.fullName} ({p.patientId})</option>)}</select>
              {fieldErrors.patientId && <small className="appointment-field-error">{fieldErrors.patientId}</small>}
            </label>
            <label>Doctor *
              <select name="doctorId" required value={form.doctorId} onChange={updateField} aria-invalid={!!fieldErrors.doctorId}><option value="">Select doctor</option>
                {doctors.map(d => <option key={d.doctorId} value={d.doctorId}>{d.fullName} · {d.specialization}</option>)}</select>
              {fieldErrors.doctorId && <small className="appointment-field-error">{fieldErrors.doctorId}</small>}
            </label>
            <div className="appointment-form-row">
              <label>Date *<input name="appointmentDate" type="date" min={localDateString()} required value={form.appointmentDate} onChange={updateField} aria-invalid={!!fieldErrors.appointmentDate}/>{fieldErrors.appointmentDate && <small className="appointment-field-error">{fieldErrors.appointmentDate}</small>}</label>
              <Time12HourInput label="Start time" name="startTime" value={form.startTime} onChange={updateField} error={fieldErrors.startTime}/>
              <Time12HourInput label="End time" name="endTime" value={form.endTime} onChange={updateField} error={fieldErrors.endTime}/>
            </div>
            <label>Reason / Notes<textarea name="reason" rows="3" maxLength="500" value={form.reason} onChange={updateField} placeholder="Reason for visit (optional)" aria-invalid={!!fieldErrors.reason}/>{fieldErrors.reason && <small className="appointment-field-error">{fieldErrors.reason}</small>}</label>
            <div className="appointment-modal-actions"><button type="button" className="appointment-cancel" onClick={() => setShowForm(false)}>Close</button>
              <button type="submit" className="appointment-primary" disabled={saving}>{saving ? "Saving..." : editing ? "Save Changes" : "Book Appointment"}</button></div>
          </form>
        </section>
      </div>}

      {toast && <div className={`appointment-toast toast-${toast.type}`} role="alert" aria-live="assertive">
        <span>{toast.type === "success" ? "Success" : "Unable to complete action"}</span>
        <p>{toast.message}</p>
        <button onClick={() => setToast(null)} aria-label="Dismiss notification"><X size={16}/></button>
      </div>}

      {confirmAction && <div className="appointment-confirm-backdrop" role="presentation">
        <section className="appointment-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="appointment-confirm-title">
          <h3 id="appointment-confirm-title">Confirm appointment update</h3>
          <p>Change <strong>{confirmAction.appointment.appointmentId}</strong> to <strong>{confirmAction.status.replace("_", " ")}</strong>?</p>
          <div><button className="appointment-cancel" onClick={() => setConfirmAction(null)}>Keep appointment</button>
            <button className="appointment-primary" onClick={confirmStatusChange}>Confirm</button></div>
        </section>
      </div>}
    </section>
  );
}
export default AppointmentManagement;
