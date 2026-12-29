import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseMedical,
  CheckCircle2,
  CircleDollarSign,
  Pencil,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import ToothSelector from "../../components/ToothSelector.jsx";
import ProcedureSelector from "../../components/ProcedureSelector.jsx";
import "./TreatmentManagement.css";

const emptyForm = {
  patientId: "",
  doctorId: "",
  treatmentDate: "",
  procedureName: "",
  toothNumber: "",
  diagnosis: "",
  notes: "",
  amount: "",
  status: "PLANNED",
};
const today = () =>
  new Date(new Date().getTime() - new Date().getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);

async function request(path, options = {}) {
  const response = await authenticatedFetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(
      data.detail || data.message || "Please check the treatment details.",
    );
    error.fieldErrors = data.fieldErrors || {};
    throw error;
  }
  return data;
}

function TreatmentManagement() {
  const { auth } = useAuth();
  const isAdmin = auth?.role === "ADMIN";
  const base = isAdmin ? "/api/admin/treatments" : "/api/doctor/treatments";
  const [rows, setRows] = useState([]);
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [catalogServices, setCatalogServices] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const patientPath = isAdmin
        ? "/api/admin/patients"
        : "/api/doctor/patients";
      const servicePath = isAdmin
        ? "/api/admin/services"
        : "/api/doctor/services";
      const requests = [request(base), request(patientPath), request(servicePath).catch(() => [])];
      if (isAdmin) requests.push(request("/api/admin/doctors"));
      const [treatments, patientRows, serviceRows = [], doctorRows = []] =
        await Promise.all(requests);
      setRows(treatments);
      setPatients(patientRows.filter((p) => p.status === "Active"));
      setCatalogServices((Array.isArray(serviceRows) ? serviceRows : []).filter((s) => s.active !== false));
      setDoctors(doctorRows.filter((d) => d.status === "Active"));
    } catch (e) {
      setError(e.message || "Unable to load treatment records.");
    } finally {
      setLoading(false);
    }
  }, [base, isAdmin]);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const patientPath = isAdmin ? "/api/admin/patients" : "/api/doctor/patients";
        const servicePath = isAdmin ? "/api/admin/services" : "/api/doctor/services";
        const requests = [request(base), request(patientPath), request(servicePath).catch(() => [])];
        if (isAdmin) requests.push(request("/api/admin/doctors"));
        const [treatments, patientRows, serviceRows = [], doctorRows = []] = await Promise.all(requests);
        if (!active) return;
        setRows(treatments);
        setPatients(patientRows.filter((p) => p.status === "Active"));
        setCatalogServices((Array.isArray(serviceRows) ? serviceRows : []).filter((s) => s.active !== false));
        setDoctors(doctorRows.filter((d) => d.status === "Active"));
        setError("");
      } catch (e) {
        if (active) setError(e.message || "Unable to load treatment records.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [base, isAdmin]);
  const filtered = useMemo(
    () =>
      rows.filter((row) => {
        const term = search.toLowerCase().trim();
        return (
          (!term ||
            [
              row.treatmentId,
              row.patientName,
              row.patientId,
              row.procedureName,
              row.doctorName,
            ].some((value) =>
              String(value || "")
                .toLowerCase()
                .includes(term),
            )) &&
          (status === "ALL" || row.status === status)
        );
      }),
    [rows, search, status],
  );
  const openCreate = () => {
    setEditing(null);
    setError("");
    setForm({ ...emptyForm, treatmentDate: today() });
    setOpen(true);
  };
  const openEdit = (row) => {
    setEditing(row);
    setError("");
    setForm({
      patientId: row.patientId,
      doctorId: row.doctorId,
      treatmentDate: row.treatmentDate,
      procedureName: row.procedureName,
      toothNumber: row.toothNumber || "",
      diagnosis: row.diagnosis || "",
      notes: row.notes || "",
      amount: row.amount,
      status: row.status,
    });
    setOpen(true);
  };
  const change = (e) => {
    const { name, value } = e.target;
    setError("");
    setFieldErrors((old) => ({ ...old, [name]: "" }));
    setForm((old) => ({ ...old, [name]: value }));
  };
  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const validation = {};
    if (!form.patientId) validation.patientId = "Please select a patient.";
    if (isAdmin && !form.doctorId)
      validation.doctorId = "Please select a doctor.";
    if (!form.treatmentDate)
      validation.treatmentDate = "Please select a treatment date.";
    if (!form.procedureName.trim())
      validation.procedureName = "Please enter a procedure name.";
    if (!form.status) validation.status = "Please select a treatment status.";
    if (Object.keys(validation).length) {
      setFieldErrors(validation);
      return;
    }
    setFieldErrors({});
    setSaving(true);
    try {
      await request(`${base}${editing ? `/${editing.treatmentId}` : ""}`, {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify({ ...form, amount: editing ? Number(editing.amount || 0) : 0 }),
      });
      setOpen(false);
      setToast(
        editing ? "Treatment record updated." : "Treatment record created.",
      );
      await load();
    } catch (e) {
      if (e.fieldErrors && Object.keys(e.fieldErrors).length) {
        setFieldErrors(e.fieldErrors);
        setError("");
      } else setError(e.message || "Unable to save the treatment record.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <section className="treatment-management">
      <div className="treatment-heading">
        <div>
          <p>CLINICAL RECORDS</p>
          <h1>Treatment Management</h1>
          <span>
            {isAdmin
              ? "View and manage all patient treatment records."
              : "Record and manage your patient treatments."}
          </span>
        </div>
        <button onClick={openCreate}>
          <Plus size={17} /> New Treatment
        </button>
      </div>
      <div className="treatment-stats">
        <article>
          <BriefcaseMedical />
          <span>Total records</span>
          <strong>{rows.length}</strong>
        </article>
        <article>
          <CheckCircle2 />
          <span>Completed</span>
          <strong>
            {rows.filter((row) => row.status === "COMPLETED").length}
          </strong>
        </article>
        <article>
          <CircleDollarSign />
          <span>Planned value</span>
          <strong>
            ₹
            {rows
              .filter((row) => row.status === "PLANNED")
              .reduce((sum, row) => sum + Number(row.amount || 0), 0)
              .toLocaleString("en-IN")}
          </strong>
        </article>
      </div>
      <div className="treatment-card">
        <div className="treatment-toolbar">
          <div>
            <h2>Treatment records</h2>
            <small>{filtered.length} record(s)</small>
          </div>
          <label>
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patient, procedure or ID"
            />
          </label>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ALL">All statuses</option>
            <option value="PLANNED">Planned</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
        {loading ? (
          <div className="treatment-empty">Loading treatment records...</div>
        ) : filtered.length === 0 ? (
          <div className="treatment-empty">No treatment records found.</div>
        ) : (
          <div className="treatment-table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Record</th>
                  <th>Patient</th>
                  <th>Doctor</th>
                  <th>Procedure</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((row) => (
                  <tr key={row.treatmentId}>
                    <td>
                      <strong>{row.treatmentId}</strong>
                      <small>
                        {row.toothNumber
                          ? `Tooth ${row.toothNumber}`
                          : "No tooth selected"}
                      </small>
                    </td>
                    <td>
                      {row.patientName}
                      <small>{row.patientId}</small>
                    </td>
                    <td>{row.doctorName}</td>
                    <td>
                      {row.procedureName}
                      <small>{row.diagnosis || "No diagnosis entered"}</small>
                    </td>
                    <td>{row.treatmentDate}</td>
                    <td>
                      ₹
                      {Number(row.amount).toLocaleString("en-IN", {
                        minimumFractionDigits: 2,
                      })}
                    </td>
                    <td>
                      <span
                        className={`treatment-status ${row.status.toLowerCase()}`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td>
                      <button
                        className="treatment-edit"
                        onClick={() => openEdit(row)}
                        title="Edit treatment"
                      >
                        <Pencil size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {open && (
        <div
          className="treatment-backdrop"
          onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <section className="treatment-modal" role="dialog" aria-modal="true">
            <header>
              <div>
                <p>CLINICAL RECORD</p>
                <h2>
                  {editing ? "Edit Treatment Record" : "New Treatment Record"}
                </h2>
              </div>
              <button onClick={() => setOpen(false)} aria-label="Close">
                <X size={18} />
              </button>
            </header>
            <form onSubmit={submit} noValidate>
              {error && (
                <div className="treatment-error" role="alert">
                  {error}
                </div>
              )}
              <div className="treatment-grid">
                <label>
                  Patient *
                  <select
                    name="patientId"
                    value={form.patientId}
                    onChange={change}
                    disabled={!!editing}
                    aria-invalid={!!fieldErrors.patientId}
                  >
                    <option value="">Select patient</option>
                    {patients.map((patient) => (
                      <option key={patient.patientId} value={patient.patientId}>
                        {patient.fullName} ({patient.patientId})
                      </option>
                    ))}
                  </select>
                  {fieldErrors.patientId && (
                    <small className="treatment-field-error">
                      {fieldErrors.patientId}
                    </small>
                  )}
                </label>
                {isAdmin && (
                  <label>
                    Doctor *
                    <select
                      name="doctorId"
                      value={form.doctorId}
                      onChange={change}
                      disabled={!!editing}
                      aria-invalid={!!fieldErrors.doctorId}
                    >
                      <option value="">Select doctor</option>
                      {doctors.map((doctor) => (
                        <option key={doctor.doctorId} value={doctor.doctorId}>
                          {doctor.fullName}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.doctorId && (
                      <small className="treatment-field-error">
                        {fieldErrors.doctorId}
                      </small>
                    )}
                  </label>
                )}
                <label>
                  Treatment date *
                  <input
                    name="treatmentDate"
                    type="date"
                    value={form.treatmentDate}
                    onChange={change}
                    aria-invalid={!!fieldErrors.treatmentDate}
                  />
                  {fieldErrors.treatmentDate && (
                    <small className="treatment-field-error">
                      {fieldErrors.treatmentDate}
                    </small>
                  )}
                </label>
                <div style={{ gridColumn: "1 / -1" }}>
                  <ProcedureSelector
                    services={catalogServices}
                    value={form.procedureName}
                    error={fieldErrors.procedureName}
                    onChange={(val) => {
                      setError("");
                      setFieldErrors((old) => ({ ...old, procedureName: "" }));
                      setForm((old) => ({ ...old, procedureName: val }));
                    }}
                  />
                </div>
                <div style={{ gridColumn: "1 / -1" }}>
                  <ToothSelector
                    value={form.toothNumber}
                    onChange={(val) => {
                      setError("");
                      setFieldErrors((old) => ({ ...old, toothNumber: "" }));
                      setForm((old) => ({ ...old, toothNumber: val }));
                    }}
                  />
                </div>
                <label>
                  Status *
                  <select
                    name="status"
                    value={form.status}
                    onChange={change}
                    aria-invalid={!!fieldErrors.status}
                  >
                    <option value="PLANNED">Planned</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                  {fieldErrors.status && (
                    <small className="treatment-field-error">
                      {fieldErrors.status}
                    </small>
                  )}
                </label>
                <label className="treatment-wide">
                  Diagnosis
                  <input
                    name="diagnosis"
                    maxLength="500"
                    value={form.diagnosis}
                    onChange={change}
                    placeholder="Clinical diagnosis (optional)"
                    aria-invalid={!!fieldErrors.diagnosis}
                  />
                  {fieldErrors.diagnosis && (
                    <small className="treatment-field-error">
                      {fieldErrors.diagnosis}
                    </small>
                  )}
                </label>
                <label className="treatment-wide">
                  Notes
                  <textarea
                    name="notes"
                    maxLength="2000"
                    rows="3"
                    value={form.notes}
                    onChange={change}
                    placeholder="Treatment notes (optional)"
                    aria-invalid={!!fieldErrors.notes}
                  />
                  {fieldErrors.notes && (
                    <small className="treatment-field-error">
                      {fieldErrors.notes}
                    </small>
                  )}
                </label>
              </div>
              <footer>
                <button
                  type="button"
                  className="treatment-cancel"
                  onClick={() => setOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="treatment-save"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editing
                      ? "Save Changes"
                      : "Create Record"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
      {toast && (
        <div className="treatment-toast" role="status">
          {toast}
          <button onClick={() => setToast("")}>
            <X size={15} />
          </button>
        </div>
      )}
    </section>
  );
}
export default TreatmentManagement;
