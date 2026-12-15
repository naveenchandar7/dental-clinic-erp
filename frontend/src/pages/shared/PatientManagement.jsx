import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Users, UserRound, X, Pencil, Eye, HeartPulse } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "./PatientManagement.css";

const emptyForm = {
  fullName: "", dateOfBirth: "", gender: "", phone: "", email: "",
  address: "", bloodGroup: "", allergies: "", medicalConditions: ""
};

function PatientManagement() {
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
  const [formErrors, setFormErrors] = useState({});
  const receptionistEditing = role === "RECEPTIONIST" && Boolean(editing);

  const loadPatients = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await authenticatedFetch(endpoint);
      const data = await response.json().catch(() => []);
      if (!response.ok) throw new Error(data.detail || data.message || data.error || (response.status === 403
        ? "You do not have permission to view patient records."
        : "Patient records could not be loaded. Please try again."));
      setPatients(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load patients.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadPatients(); }, [endpoint]);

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
    setForm((current) => ({ ...current, [name]: value }));
    setFormErrors((current) => ({ ...current, [name]: "" }));
  };

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError("");
    setFormErrors({});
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
    setError("");
    setFormErrors({});
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setForm(emptyForm);
    setFormErrors({});
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormErrors({});
    setSaving(true);
    const validation = {};
    if (!form.fullName.trim()) validation.fullName = "Enter the patient's full name.";
    else if (form.fullName.trim().length > 120) validation.fullName = "Full name must be 120 characters or fewer.";
    if (!form.dateOfBirth) validation.dateOfBirth = "Select the patient's date of birth.";
    else if (form.dateOfBirth >= new Date().toISOString().slice(0, 10)) validation.dateOfBirth = "Date of birth must be before today.";
    if (!form.gender) validation.gender = "Select the patient's gender.";
    const digits = form.phone.replace(/\\D/g, "");
    if (!form.phone.trim()) validation.phone = "Enter a contact phone number.";
    else if (digits.length < 10 || digits.length > 15) validation.phone = "Phone number must contain 10 to 15 digits.";
    if (form.email.trim() && !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(form.email.trim())) validation.email = "Enter a valid email address, for example patient@example.com.";
    if (Object.values(validation).some(Boolean)) {
      setFormErrors(validation);
      setSaving(false);
      return;
    }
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
        const detail = data.detail || data.message || data.error || "";
        const lower = detail.toLowerCase();
        if (response.status === 409 && lower.includes("phone")) {
          setFormErrors({ phone: editing ? "This phone number is already registered to another patient." : "A patient with this phone number is already registered." });
        } else if (response.status === 409 && lower.includes("email")) {
          setFormErrors({ email: "This email address is already registered to another patient. Use a different email address." });
        } else if (response.status === 400 || response.status === 422) {
          setFormErrors({ form: detail || "Some details are invalid. Please review the highlighted fields." });
        } else if (response.status === 403) {
          setFormErrors({ form: "Your account does not have permission to save patient records. Contact an administrator." });
        } else if (response.status === 404) {
          setFormErrors({ form: "This patient record could not be found. Refresh the patient list and try again." });
        } else {
          setFormErrors({ form: detail || "Patient details could not be saved. Please try again." });
        }
        return;
      }
      await loadPatients();
      closeForm();
    } catch (err) {
      setFormErrors({ form: err.message || "Unable to save patient details. Please try again." });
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

      {error && <p className="patient-error" role="alert">{error}</p>}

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
                  <button type="button" title="View patient" onClick={() => setSelected(patient)}><Eye size={16} /> View</button>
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
            {formErrors.form && <div className="patient-form-error" role="alert" aria-live="assertive">{formErrors.form}</div>}
            <div className="patient-form-section"><h3><UserRound size={16} /> Personal Information</h3>
              <div className="patient-form-grid">
                <label>Full Name *<input name="fullName" required maxLength="120" value={form.fullName} onChange={updateField} aria-invalid={Boolean(formErrors.fullName)} aria-describedby={formErrors.fullName ? "patient-fullname-error" : undefined} placeholder="Patient full name" />{formErrors.fullName && <small id="patient-fullname-error" className="patient-field-error">{formErrors.fullName}</small>}</label>
                <label>Date of Birth *<input name="dateOfBirth" required type="date" max={new Date().toISOString().slice(0,10)} value={form.dateOfBirth} onChange={updateField} aria-invalid={Boolean(formErrors.dateOfBirth)} />{formErrors.dateOfBirth && <small className="patient-field-error">{formErrors.dateOfBirth}</small>}</label>
                <label>Gender *<select name="gender" required value={form.gender} onChange={updateField} aria-invalid={Boolean(formErrors.gender)}><option value="">Select gender</option><option>Male</option><option>Female</option><option>Other</option></select>{formErrors.gender && <small className="patient-field-error">{formErrors.gender}</small>}</label>
                <label>Phone Number *<input name="phone" required type="tel" maxLength="20" value={form.phone} onChange={updateField} aria-invalid={Boolean(formErrors.phone)} placeholder="10-digit phone number" />{formErrors.phone && <small className="patient-field-error">{formErrors.phone}</small>}</label>
                <label>Email Address<input name="email" type="email" maxLength="254" value={form.email} onChange={updateField} aria-invalid={Boolean(formErrors.email)} placeholder="patient@example.com" />{formErrors.email && <small className="patient-field-error">{formErrors.email}</small>}</label>
                <label>Blood Group<select name="bloodGroup" value={form.bloodGroup} onChange={updateField}><option value="">Not known</option>{["A+","A-","B+","B-","AB+","AB-","O+","O-"].map((group) => <option key={group}>{group}</option>)}</select></label>
                <label className="patient-full-field">Address<textarea name="address" rows="2" maxLength="500" value={form.address} onChange={updateField} placeholder="Patient address" /></label>
              </div>
            </div>
            {(!receptionistEditing) && <div className="patient-form-section"><h3><HeartPulse size={16} /> Medical Information</h3>
              <div className="patient-form-grid">
                <label className="patient-full-field">Known Allergies<textarea name="allergies" rows="2" maxLength="1000" value={form.allergies} onChange={updateField} placeholder="Mention known allergies, or write None / Not known" /></label>
                <label className="patient-full-field">Existing Medical Conditions<textarea name="medicalConditions" rows="2" maxLength="1500" value={form.medicalConditions} onChange={updateField} placeholder="Mention existing conditions, or write None / Not known" /></label>
              </div>
              <p className="patient-note">Record only information provided or confirmed by the patient. The doctor can review these details during consultation.</p>
            </div>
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
