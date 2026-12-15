import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2, CirclePause, ClipboardList, FileText, Plus,
  Search, Stethoscope, Upload, UserRound, X, Pencil, Power
} from "lucide-react";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "./DoctorManagement.css";

const getInitialForm = () => {
  const now = new Date();
  const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
  return {
    fullName: "", email: "", phone: "", qualification: "", specialization: "",
    experience: "", registrationNumber: "", joiningDate: today, temporaryPassword: ""
  };
};

const fieldLabels = {
  fullName: "doctor's full name",
  email: "email address",
  phone: "phone number",
  qualification: "qualification",
  specialization: "specialization",
  experience: "years of experience",
  registrationNumber: "medical registration number",
  joiningDate: "joining date",
  temporaryPassword: "temporary password"
};

function DoctorManagement() {
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [form, setForm] = useState(getInitialForm());
  const [errors, setErrors] = useState({});
  const [photo, setPhoto] = useState("");
  const [photoName, setPhotoName] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");

  useEffect(() => {
    let active = true;
    const loadDoctors = async () => {
      try {
        const response = await authenticatedFetch(`${API_URL}/api/admin/doctors`);
        const data = await response.json().catch(() => []);
        if (!response.ok) throw new Error(data.detail || data.message || data.error || "Unable to load doctors.");
        if (active) setDoctors(data.map((doctor) => ({ ...doctor, photo: "", status: doctor.status || "Active" })));
      } catch (error) {
        if (active) setApiError(error.message || "Unable to load doctors.");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDoctors();
    return () => { active = false; };
  }, []);

  const filteredDoctors = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return doctors;
    return doctors.filter((doctor) =>
      [doctor.doctorId, doctor.fullName, doctor.email, doctor.specialization]
        .some((value) => value.toLowerCase().includes(query))
    );
  }, [doctors, search]);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const validateForm = () => {
    const nextErrors = {};
    Object.entries(fieldLabels).forEach(([name, label]) => {
      if (!(editingDoctor && name === "temporaryPassword") && !String(form[name]).trim()) nextErrors[name] = `Please enter ${label}.`;
    });

    const email = form.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      nextErrors.email = "Please enter a valid email address.";
    } else if (!editingDoctor && email && doctors.some((doctor) => doctor.email.toLowerCase() === email.toLowerCase())) {
      nextErrors.email = "A doctor account with this email already exists.";
    }

    const phoneDigits = form.phone.replace(/\D/g, "");
    if (form.phone.trim() && (phoneDigits.length < 10 || phoneDigits.length > 15)) {
      nextErrors.phone = "Enter a valid phone number with 10 to 15 digits.";
    }

    if (form.experience.trim()) {
      const years = Number(form.experience);
      if (!Number.isInteger(years) || years < 0 || years > 60) {
        nextErrors.experience = "Experience must be a whole number between 0 and 60.";
      }
    }

    const registrationNumber = form.registrationNumber.trim();
    if (registrationNumber && !/^[A-Za-z0-9][A-Za-z0-9/-]{3,29}$/.test(registrationNumber)) {
      nextErrors.registrationNumber = "Use 4–30 letters, numbers, / or - (as printed on the certificate).";
    } else if (registrationNumber && doctors.some((doctor) => doctor.doctorId !== editingDoctor?.doctorId && doctor.registrationNumber.toLowerCase() === registrationNumber.toLowerCase())) {
      nextErrors.registrationNumber = "This medical registration number is already registered.";
    }

    const today = getInitialForm().joiningDate;
    if (form.joiningDate && form.joiningDate < today && form.joiningDate !== editingDoctor?.joiningDate) {
      nextErrors.joiningDate = "Joining date cannot be earlier than today.";
    }

    if (!editingDoctor && form.temporaryPassword && form.temporaryPassword.length < 8) {
      nextErrors.temporaryPassword = "Temporary password must contain at least 8 characters.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setErrors((current) => ({ ...current, photo: "Please choose a valid image file." }));
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors((current) => ({ ...current, photo: "Profile photo must be smaller than 5 MB." }));
      event.target.value = "";
      return;
    }
    setErrors((current) => ({ ...current, photo: "" }));
    if (photo) URL.revokeObjectURL(photo);
    setPhoto(URL.createObjectURL(file));
    setPhotoName(file.name);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setApiError("");
    if (!validateForm()) return;
    setSubmitting(true);
    try {
      const payload = {
        fullName: form.fullName.trim(), phone: form.phone.trim(),
        qualification: form.qualification.trim(), specialization: form.specialization.trim(),
        experience: Number(form.experience), registrationNumber: form.registrationNumber.trim(),
        joiningDate: form.joiningDate
      };
      const url = editingDoctor
        ? `${API_URL}/api/admin/doctors/${encodeURIComponent(editingDoctor.doctorId)}`
        : `${API_URL}/api/admin/doctors`;
      const response = await authenticatedFetch(url, {
        method: editingDoctor ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingDoctor ? payload : { ...payload, email: form.email.trim(), temporaryPassword: form.temporaryPassword })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const message = data.detail || data.message || data.error || "";
        const lower = message.toLowerCase();
        if (response.status === 409 && lower.includes("email")) setErrors((current) => ({ ...current, email: "This email address is already linked to an existing user or doctor account." }));
        else if (response.status === 409 && lower.includes("registration")) setErrors((current) => ({ ...current, registrationNumber: "This medical registration number is already registered. Check the number and try again." }));
        else if (response.status === 400 || response.status === 422) setApiError(message || "Some doctor details are invalid. Review the highlighted fields.");
        else if (response.status === 403) setApiError("Your account does not have permission to manage doctor profiles.");
        else setApiError(message || "Doctor profile could not be saved. Please try again.");
        return;
      }
      setDoctors((current) => editingDoctor
        ? current.map((doctor) => doctor.doctorId === data.doctorId ? { ...doctor, ...data } : doctor)
        : [...current, { ...data, photo: "" }]);
      resetForm();
    } catch (error) {
      setApiError(error.message || "A network error prevented saving the doctor profile. Check your connection and try again.");
    } finally { setSubmitting(false); }
  };

  const openEditForm = (doctor) => {
    setEditingDoctor(doctor);
    setForm({ fullName: doctor.fullName, email: doctor.email, phone: doctor.phone, qualification: doctor.qualification, specialization: doctor.specialization, experience: String(doctor.experience), registrationNumber: doctor.registrationNumber, joiningDate: doctor.joiningDate, temporaryPassword: "" });
    setErrors({});
    setApiError("");
    setShowForm(true);
  };

  const toggleDoctorStatus = async (doctor) => {
    setApiError("");
    try {
      const nextActive = doctor.status !== "Active";
      const response = await authenticatedFetch(`${API_URL}/api/admin/doctors/${encodeURIComponent(doctor.doctorId)}/status?active=${nextActive}`, { method: "PATCH" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.detail || data.message || data.error || "Unable to update doctor status.");
      setDoctors((current) => current.map((item) => item.doctorId === data.doctorId ? { ...item, ...data } : item));
    } catch (error) {
      setApiError(error.message || "Unable to update doctor status.");
    }
  };

  const resetForm = () => {
    if (photo) URL.revokeObjectURL(photo);
    setForm(getInitialForm());
    setEditingDoctor(null);
    setErrors({});
    setPhoto("");
    setPhotoName("");
    setShowForm(false);
  };

  const openForm = () => {
    setEditingDoctor(null);
    setForm(getInitialForm());
    setErrors({});
    setApiError("");
    setShowForm(true);
  };

  const ErrorText = ({ name }) => errors[name]
    ? <span className="doctor-field-error" role="alert">{errors[name]}</span>
    : null;

  return (
    <section className="doctor-management">
      <div className="doctor-page-heading">
        <div>
          <p className="doctor-eyebrow">CLINIC OPERATIONS</p>
          <h1>Doctor Management</h1>
          <p className="doctor-subtitle">Manage doctor profiles and their login accounts.</p>
        </div>
        <button type="button" className="doctor-primary-button" onClick={openForm}>
          <Plus size={17} strokeWidth={2} /> Add Doctor
        </button>
      </div>

      {apiError && !showForm && <p className="doctor-field-error" role="alert">{apiError}</p>}
      {loading && <p className="doctor-form-note">Loading doctor records...</p>}
      <div className="doctor-stat-grid">
        <article className="doctor-stat-card">
          <span className="doctor-stat-icon"><Stethoscope size={21} /></span>
          <div><p>Total Doctors</p><strong>{doctors.length}</strong></div>
        </article>
        <article className="doctor-stat-card">
          <span className="doctor-stat-icon active-icon"><CheckCircle2 size={21} /></span>
          <div><p>Active Doctors</p><strong>{doctors.filter((doctor) => doctor.status === "Active").length}</strong></div>
        </article>
        <article className="doctor-stat-card">
          <span className="doctor-stat-icon inactive-icon"><CirclePause size={21} /></span>
          <div><p>Inactive Doctors</p><strong>{doctors.filter((doctor) => doctor.status === "Inactive").length}</strong></div>
        </article>
      </div>

      <div className="doctor-list-card">
        <div className="doctor-list-toolbar">
          <div>
            <h2>Doctor List</h2>
            <p>View and manage registered doctors</p>
          </div>
          <label className="doctor-search">
            <Search size={17} aria-hidden="true" />
            <input
              type="search"
              placeholder="Search by name, ID or specialization"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>

        {loading ? (
          <div className="doctor-empty-state"><p>Loading doctor records...</p></div>
        ) : filteredDoctors.length === 0 ? (
          <div className="doctor-empty-state">
            <div className="doctor-empty-icon"><Stethoscope size={27} /></div>
            <h3>{search ? "No doctors found" : "No doctors added yet"}</h3>
            <p>{search ? "Try another name, doctor ID or specialization." : "Add your first doctor to start managing doctor profiles."}</p>
            {!search && <button type="button" className="doctor-outline-button" onClick={openForm}><Plus size={16} /> Add your first doctor</button>}
          </div>
        ) : (
          <div className="doctor-table-wrap">
            <table className="doctor-table">
              <thead><tr>
                <th>Doctor</th><th>Doctor ID</th><th>Specialization</th><th>Phone</th><th>Email</th><th>Status</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {filteredDoctors.map((doctor) => (
                  <tr key={doctor.doctorId}>
                    <td><div className="doctor-person-cell">
                      {doctor.photo ? <img src={doctor.photo} alt="" /> : <span className="doctor-avatar">{doctor.fullName.charAt(0).toUpperCase()}</span>}
                      <strong>{doctor.fullName}</strong>
                    </div></td>
                    <td>{doctor.doctorId}</td><td>{doctor.specialization}</td><td>{doctor.phone}</td><td>{doctor.email}</td>
                    <td><span className={`doctor-status ${doctor.status === "Inactive" ? "inactive" : ""}`}>{doctor.status}</span></td>
                    <td className="doctor-actions-cell"><button className="doctor-view-button" type="button" title="View doctor details" onClick={() => setSelectedDoctor(doctor)}>View</button><button className="doctor-action-icon" type="button" title="Edit doctor" onClick={() => openEditForm(doctor)}><Pencil size={15} /></button><button className="doctor-action-icon" type="button" title={doctor.status === "Active" ? "Deactivate doctor" : "Activate doctor"} onClick={() => toggleDoctorStatus(doctor)}><Power size={15} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="doctor-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) resetForm();
        }}>
          <section className="doctor-modal" role="dialog" aria-modal="true" aria-labelledby="doctor-form-title">
            <div className="doctor-modal-heading">
              <div><p className="doctor-eyebrow">DOCTOR PROFILE</p><h2 id="doctor-form-title">{editingDoctor ? "Edit Doctor Profile" : "Add New Doctor"}</h2><p>Enter the doctor's personal and professional details.</p></div>
              <button type="button" className="doctor-close-button" onClick={resetForm} aria-label="Close"><X size={18} /></button>
            </div>
            <form noValidate onSubmit={handleSubmit}>
              {apiError && <p className="doctor-form-api-error" role="alert" aria-live="assertive">{apiError}</p>}
              <div className="doctor-form-section">
                <h3><UserRound size={16} /> Personal Information</h3>
                <div className="doctor-form-grid">
                  <div className="doctor-photo-field">
                    <span>Profile Photo <small>(Optional)</small></span>
                    <label className="doctor-photo-upload">
                      {photo ? <img src={photo} alt="Doctor preview" /> : <span className="doctor-photo-placeholder"><Upload size={20} /></span>}
                      <span>{photoName || "Upload photo"}</span>
                      <input type="file" accept="image/*" onChange={handlePhoto} />
                    </label>
                    <ErrorText name="photo" />
                  </div>
                  <label className="doctor-form-field"><span className="doctor-field-label">Full Name <b>*</b></span>
                    <input name="fullName" value={form.fullName} onChange={updateField} placeholder="Dr. Full Name" aria-invalid={Boolean(errors.fullName)} />
                    <ErrorText name="fullName" />
                  </label>
                  <label className="doctor-form-field"><span className="doctor-field-label">Email Address <b>*</b></span>
                    <input name="email" type="email" value={form.email} onChange={updateField} placeholder="doctor@example.com" readOnly={Boolean(editingDoctor)} aria-invalid={Boolean(errors.email)} />
                    <ErrorText name="email" />
                  </label>
                  <label className="doctor-form-field"><span className="doctor-field-label">Phone Number <b>*</b></span>
                    <input name="phone" type="tel" value={form.phone} onChange={updateField} placeholder="Enter phone number" aria-invalid={Boolean(errors.phone)} />
                    <ErrorText name="phone" />
                  </label>
                </div>
              </div>
              <div className="doctor-form-section">
                <h3><ClipboardList size={16} /> Professional Information</h3>
                <div className="doctor-form-grid">
                  <label className="doctor-form-field"><span className="doctor-field-label">Qualification <b>*</b></span>
                    <input name="qualification" value={form.qualification} onChange={updateField} placeholder="e.g. BDS, MDS" aria-invalid={Boolean(errors.qualification)} />
                    <ErrorText name="qualification" />
                  </label>
                  <label className="doctor-form-field"><span className="doctor-field-label">Specialization <b>*</b></span>
                    <input name="specialization" value={form.specialization} onChange={updateField} placeholder="e.g. Orthodontics" aria-invalid={Boolean(errors.specialization)} />
                    <ErrorText name="specialization" />
                  </label>
                  <label className="doctor-form-field"><span className="doctor-field-label">Years of Experience <b>*</b></span>
                    <input name="experience" type="number" min="0" max="60" value={form.experience} onChange={updateField} placeholder="e.g. 5" aria-invalid={Boolean(errors.experience)} />
                    <ErrorText name="experience" />
                  </label>
                  <label className="doctor-form-field"><span className="doctor-field-label">Medical Registration Number <b>*</b></span>
                    <input name="registrationNumber" value={form.registrationNumber} onChange={updateField} placeholder="e.g. TNMC/R/12345" aria-invalid={Boolean(errors.registrationNumber)} />
                    <ErrorText name="registrationNumber" />
                  </label>
                  <label className="doctor-form-field"><span className="doctor-field-label">Joining Date <b>*</b></span>
                    <input name="joiningDate" type="date" min={getInitialForm().joiningDate} value={form.joiningDate} onChange={updateField} aria-invalid={Boolean(errors.joiningDate)} />
                    <ErrorText name="joiningDate" />
                  </label>
                </div>
              </div>
              {!editingDoctor && <div className="doctor-form-section">
                <h3><FileText size={16} /> Login Account</h3>
                <div className="doctor-form-grid">
                  <label className="doctor-form-field">Login Email
                    <input value={form.email} readOnly placeholder="Enter email above" />
                  </label>
                  <label className="doctor-form-field"><span className="doctor-field-label">Temporary Password <b>*</b></span>
                    <input name="temporaryPassword" type="password" value={form.temporaryPassword} onChange={updateField} placeholder="Set temporary password" aria-invalid={Boolean(errors.temporaryPassword)} />
                    <ErrorText name="temporaryPassword" />
                  </label>
                </div>
                <p className="doctor-form-note">The doctor will sign in using this email address. Login role will be set to DOCTOR. The doctor must change this temporary password on first login.</p>
              </div>}
              <div className="doctor-modal-actions">
                <button type="button" className="doctor-cancel-button" onClick={resetForm}>Cancel</button>
                <button type="submit" className="doctor-primary-button" disabled={submitting}>{submitting ? "Saving..." : editingDoctor ? "Save Changes" : "Create Doctor Profile"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
      {selectedDoctor && (
        <div className="doctor-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedDoctor(null);
        }}>
          <section className="doctor-modal" role="dialog" aria-modal="true" aria-labelledby="doctor-view-title">
            <div className="doctor-modal-heading">
              <div>
                <p className="doctor-eyebrow">DOCTOR PROFILE</p>
                <h2 id="doctor-view-title">{selectedDoctor.fullName}</h2>
                <p>{selectedDoctor.doctorId} · {selectedDoctor.status}</p>
              </div>
              <button type="button" className="doctor-close-button" onClick={() => setSelectedDoctor(null)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="doctor-view-details">
              <div className="doctor-view-section">
                <h3><UserRound size={16} /> Personal Information</h3>
                <dl>
                  <div><dt>Email Address</dt><dd>{selectedDoctor.email}</dd></div>
                  <div><dt>Phone Number</dt><dd>{selectedDoctor.phone}</dd></div>
                </dl>
              </div>
              <div className="doctor-view-section">
                <h3><ClipboardList size={16} /> Professional Information</h3>
                <dl>
                  <div><dt>Qualification</dt><dd>{selectedDoctor.qualification}</dd></div>
                  <div><dt>Specialization</dt><dd>{selectedDoctor.specialization}</dd></div>
                  <div><dt>Years of Experience</dt><dd>{selectedDoctor.experience}</dd></div>
                  <div><dt>Medical Registration Number</dt><dd>{selectedDoctor.registrationNumber}</dd></div>
                  <div><dt>Joining Date</dt><dd>{selectedDoctor.joiningDate}</dd></div>
                </dl>
              </div>
            </div>
            <div className="doctor-modal-actions">
              <button type="button" className="doctor-primary-button" onClick={() => setSelectedDoctor(null)}>Close</button>
            </div>
          </section>
        </div>
      )}
      <p className="doctor-dev-note">Doctor records are loaded from the clinic database.</p>
    </section>
  );
}

export default DoctorManagement;
