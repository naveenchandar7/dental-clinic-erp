import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Search, Users, UserRound, X, Pencil, Eye, HeartPulse } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "./PatientManagement.css";

const emptyForm = {
  fullName: "", dateOfBirth: "", gender: "", phone: "", email: "",
  address: "", bloodGroup: "", allergies: "", medicalConditions: ""
};

function PatientManagement() {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const role = auth?.role || "";
  const readOnly = role === "DOCTOR";
  const workspace = role === "ADMIN" ? "admin" : role === "RECEPTIONIST" ? "reception" : "doctor";
  const endpoint = `${API_URL}/api/${workspace}/patients`;

  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});

  const receptionistEditing = role === "RECEPTIONIST" && Boolean(editing);

  const loadPatients = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await authenticatedFetch(endpoint);
      const data = await response.json().catch(() => []);
      if (!response.ok) throw new Error(data.message || data.error || "Unable to load patients.");
      setPatients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load patients.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await authenticatedFetch(endpoint);
        const data = await response.json().catch(() => []);
        if (!response.ok) throw new Error(data.message || data.error || "Unable to load patients.");
        if (active) {
          setPatients(Array.isArray(data) ? data : []);
          setError("");
        }
      } catch (err) {
        if (active) setError(err.message || "Unable to load patients.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [endpoint]);

  const filteredPatients = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return patients;
    return patients.filter((patient) =>
      [patient.patientId, patient.fullName, patient.phone, patient.email]
        .some((value) => (value || "").toLowerCase().includes(query))
    );
  }, [patients, search]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setFieldErrors((current) => ({ ...current, [name]: "" }));
    setForm((current) => ({ ...current, [name]: value }));
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setFieldErrors({});
    setError("");
    setShowForm(true);
  };

  const openEdit = (patient) => {
    setEditing(patient);
    setForm({
      fullName: patient.fullName || "",
      dateOfBirth: patient.dateOfBirth || "",
      gender: patient.gender || "",
      phone: patient.phone || "",
      email: patient.email || "",
      address: patient.address || "",
      bloodGroup: patient.bloodGroup || "",
      allergies: patient.allergies || "",
      medicalConditions: patient.medicalConditions || ""
    });
    setFieldErrors({});
    setError("");
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm(emptyForm);
    setFieldErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setSaving(true);
    try {
      const response = await authenticatedFetch(
        editing ? `${endpoint}/${encodeURIComponent(editing.patientId)}` : endpoint,
        {
          method: editing ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...form,
            fullName: form.fullName.trim(),
            phone: form.phone.trim(),
            email: form.email.trim(),
            address: form.address.trim(),
            allergies: form.allergies.trim(),
            medicalConditions: form.medicalConditions.trim()
          })
        }
      );
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const requestError = new Error(data.message || data.error || "Unable to save patient.");
        requestError.fieldErrors = data.fieldErrors || {};
        throw requestError;
      }
      await loadPatients();
      closeForm();
    } catch (err) {
      const msg = err.message || "Unable to save patient.";
      const nextFieldErrors = { ...(err.fieldErrors || {}) };
      if (!nextFieldErrors.phone && msg.toLowerCase().includes("phone")) {
        nextFieldErrors.phone = msg;
      }
      setError(msg);
      setFieldErrors(nextFieldErrors);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="patient-management">
      <div className="patient-heading">
        <div>
          <p className="patient-eyebrow">CLINIC OPERATIONS</p>
          <h1>{readOnly ? "My Patients" : "Patient Management"}</h1>
          <p className="patient-subtitle">
            {readOnly ? "View patient profiles and medical information." : "Register and manage patient profiles."}
          </p>
        </div>
        {!readOnly && <button className="patient-primary-button" type="button" onClick={openCreate}>
          <Plus size={17} /> Register Patient
        </button>}
      </div>

      {!showForm && error && <p className="patient-error" role="alert">{error}</p>}

      <div className="patient-stat-card">
        <span className="patient-stat-icon"><Users size={21} /></span>
        <div><p>Total Patients</p><strong>{patients.length}</strong></div>
      </div>

      <div className="patient-list-card">
        <div className="patient-toolbar">
          <div><h2>Patient List</h2><p>{readOnly ? "Patient records available for consultation" : "View and manage registered patients"}</p></div>
          <label className="patient-search"><Search size={17} />
            <input type="search" placeholder="Search by name, patient ID or phone" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
        </div>
        {loading ? <div className="patient-empty">Loading patient records...</div> :
          filteredPatients.length === 0 ? <div className="patient-empty">
            <span className="patient-empty-icon"><Users size={27} /></span>
            <h3>{search ? "No patients found" : "No patients registered yet"}</h3>
            <p>{search ? "Try another name, patient ID or phone number." : "Register your first patient to get started."}</p>
            {!readOnly && !search && <button className="patient-outline-button" type="button" onClick={openCreate}><Plus size={16} /> Register Patient</button>}
          </div> :
          <div className="patient-table-wrap"><table className="patient-table">
            <thead><tr><th>Patient</th><th>Patient ID</th><th>Age</th><th>Phone</th><th>Gender</th><th>Actions</th></tr></thead>
            <tbody>{filteredPatients.map((patient) => {
              const age = Math.max(0, new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear());
              return <tr key={patient.patientId}>
                <td><div className="patient-person"><span className="patient-avatar">{patient.fullName.charAt(0).toUpperCase()}</span><strong>{patient.fullName}</strong></div></td>
                <td>{patient.patientId}</td><td>{age}</td><td>{patient.phone}</td><td>{patient.gender}</td>
                <td className="patient-actions">
                  <button type="button" title="View patient profile" onClick={() => navigate(`/${workspace}/patients/${encodeURIComponent(patient.patientId)}`)}><Eye size={16} /> Profile</button>
                  {!readOnly && <button type="button" title="Edit patient" onClick={() => openEdit(patient)}><Pencil size={15} /></button>}
                </td>
              </tr>;
            })}</tbody>
          </table></div>
        }
      </div>

      {showForm && <div className="patient-backdrop" onMouseDown={(event) => event.target === event.currentTarget && closeForm()}>
        <section className="patient-modal" role="dialog" aria-modal="true" aria-labelledby="patient-form-title">
          <div className="patient-modal-heading">
            <div><p className="patient-eyebrow">PATIENT PROFILE</p><h2 id="patient-form-title">{editing ? "Edit Patient" : "Register New Patient"}</h2><p>Enter the patient's personal and medical information.</p></div>
            <button className="patient-close" type="button" onClick={closeForm} aria-label="Close"><X size={18} /></button>
          </div>
          <form noValidate onSubmit={handleSubmit}>
            {error && <p className="patient-error" role="alert" style={{ marginBottom: 14 }}>{error}</p>}
            <div className="patient-form-section"><h3><UserRound size={16} /> Personal Information</h3>
              <div className="patient-form-grid">
                <label>Full Name *<input name="fullName" required maxLength="120" value={form.fullName} onChange={updateField} placeholder="Patient full name" aria-invalid={!!fieldErrors.fullName} />{fieldErrors.fullName && <small className="patient-field-error">{fieldErrors.fullName}</small>}</label>
                <label>Date of Birth *<input name="dateOfBirth" required type="date" max={new Date().toISOString().slice(0,10)} value={form.dateOfBirth} onChange={updateField} aria-invalid={!!fieldErrors.dateOfBirth} />{fieldErrors.dateOfBirth && <small className="patient-field-error">{fieldErrors.dateOfBirth}</small>}</label>
                <label>Gender *<select name="gender" required value={form.gender} onChange={updateField} aria-invalid={!!fieldErrors.gender}><option value="">Select gender</option><option>Male</option><option>Female</option><option>Other</option></select>{fieldErrors.gender && <small className="patient-field-error">{fieldErrors.gender}</small>}</label>
                <label>Phone Number *<input name="phone" required type="tel" maxLength="10" value={form.phone} onChange={updateField} placeholder="10-digit mobile number" aria-invalid={!!fieldErrors.phone} />{fieldErrors.phone && <small className="patient-field-error">{fieldErrors.phone}</small>}</label>
                <label>Email Address<input name="email" type="email" maxLength="254" value={form.email} onChange={updateField} placeholder="patient@example.com" aria-invalid={!!fieldErrors.email} />{fieldErrors.email && <small className="patient-field-error">{fieldErrors.email}</small>}</label>
                <label>Blood Group<select name="bloodGroup" value={form.bloodGroup} onChange={updateField} aria-invalid={!!fieldErrors.bloodGroup}><option value="">Not known</option>{["A+","A-","B+","B-","AB+","AB-","O+","O-"].map((group) => <option key={group}>{group}</option>)}</select>{fieldErrors.bloodGroup && <small className="patient-field-error">{fieldErrors.bloodGroup}</small>}</label>
                <label className="patient-full-field">Address<textarea name="address" rows="2" maxLength="500" value={form.address} onChange={updateField} placeholder="Patient address" aria-invalid={!!fieldErrors.address} />{fieldErrors.address && <small className="patient-field-error">{fieldErrors.address}</small>}</label>
              </div>
            </div>
            {(!receptionistEditing) && <div className="patient-form-section"><h3><HeartPulse size={16} /> Medical Information</h3>
              <div className="patient-form-grid">
                <label className="patient-full-field">Known Allergies<textarea name="allergies" rows="2" maxLength="1000" value={form.allergies} onChange={updateField} placeholder="Mention known allergies, or write None / Not known" aria-invalid={!!fieldErrors.allergies} />{fieldErrors.allergies && <small className="patient-field-error">{fieldErrors.allergies}</small>}</label>
                <label className="patient-full-field">Existing Medical Conditions<textarea name="medicalConditions" rows="2" maxLength="1500" value={form.medicalConditions} onChange={updateField} placeholder="Mention existing conditions, or write None / Not known" aria-invalid={!!fieldErrors.medicalConditions} />{fieldErrors.medicalConditions && <small className="patient-field-error">{fieldErrors.medicalConditions}</small>}</label>
              </div>
              <p className="patient-note">Record only information provided or confirmed by the patient. The doctor can review these details during consultation.</p>
            </div>}
            <div className="patient-modal-actions"><button className="patient-cancel" type="button" onClick={closeForm}>Cancel</button><button className="patient-primary-button" type="submit" disabled={saving}>{saving ? "Saving..." : editing ? "Save Changes" : "Register Patient"}</button></div>
          </form>
        </section>
      </div>}

      {selected && <div className="patient-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setSelected(null)}>
        <section className="patient-modal patient-detail-modal" role="dialog" aria-modal="true" aria-labelledby="patient-detail-title">
          <div className="patient-modal-heading"><div><p className="patient-eyebrow">PATIENT PROFILE · {selected.patientId}</p><h2 id="patient-detail-title">{selected.fullName}</h2><p>{selected.gender} · {selected.dateOfBirth}</p></div><button className="patient-close" type="button" onClick={() => setSelected(null)} aria-label="Close"><X size={18} /></button></div>
          <div className="patient-details">
            <h3><UserRound size={16} /> Personal Information</h3>
            <dl><div><dt>Phone</dt><dd>{selected.phone}</dd></div><div><dt>Email</dt><dd>{selected.email || "—"}</dd></div><div><dt>Blood Group</dt><dd>{selected.bloodGroup || "Not recorded"}</dd></div><div><dt>Address</dt><dd>{selected.address || "Not recorded"}</dd></div></dl>
            <h3><HeartPulse size={16} /> Medical Information</h3>
            <dl><div><dt>Known Allergies</dt><dd>{selected.allergies || "Not recorded"}</dd></div><div><dt>Existing Medical Conditions</dt><dd>{selected.medicalConditions || "Not recorded"}</dd></div></dl>
          </div>
          <div className="patient-modal-actions"><button className="patient-primary-button" type="button" onClick={() => setSelected(null)}>Close</button></div>
        </section>
      </div>}
    </section>
  );
}

export default PatientManagement;
