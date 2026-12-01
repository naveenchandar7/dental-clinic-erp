import { useMemo, useState } from "react";
import "./DoctorManagement.css";

const initialForm = {
  fullName: "", email: "", phone: "", qualification: "", specialization: "",
  experience: "", registrationNumber: "", joiningDate: "", temporaryPassword: ""
};

function DoctorManagement() {
  const [doctors, setDoctors] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [photo, setPhoto] = useState("");
  const [photoName, setPhotoName] = useState("");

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
  };

  const handlePhoto = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    setPhoto(URL.createObjectURL(file));
    setPhotoName(file.name);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const nextId = `DOC${String(doctors.length + 1).padStart(3, "0")}`;
    setDoctors((current) => [...current, {
      ...form,
      doctorId: nextId,
      photo,
      status: "Active"
    }]);
    setForm(initialForm);
    setPhoto("");
    setPhotoName("");
    setShowForm(false);
  };

  const closeForm = () => {
    setShowForm(false);
    setForm(initialForm);
    setPhoto("");
    setPhotoName("");
  };

  return (
    <section className="doctor-management">
      <div className="doctor-page-heading">
        <div>
          <p className="doctor-eyebrow">CLINIC OPERATIONS</p>
          <h1>Doctor Management</h1>
          <p className="doctor-subtitle">Manage doctor profiles and their login accounts.</p>
        </div>
        <button className="doctor-primary-button" onClick={() => setShowForm(true)}>
          <span aria-hidden="true">＋</span> Add Doctor
        </button>
      </div>

      <div className="doctor-stat-grid">
        <article className="doctor-stat-card">
          <span className="doctor-stat-icon">♧</span>
          <div><p>Total Doctors</p><strong>{doctors.length}</strong></div>
        </article>
        <article className="doctor-stat-card">
          <span className="doctor-stat-icon active-icon">✓</span>
          <div><p>Active Doctors</p><strong>{doctors.filter((doctor) => doctor.status === "Active").length}</strong></div>
        </article>
        <article className="doctor-stat-card">
          <span className="doctor-stat-icon inactive-icon">Ⅱ</span>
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
            <span aria-hidden="true">⌕</span>
            <input
              type="search"
              placeholder="Search by name, ID or specialization"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>
        </div>

        {filteredDoctors.length === 0 ? (
          <div className="doctor-empty-state">
            <div className="doctor-empty-icon">♧</div>
            <h3>{search ? "No doctors found" : "No doctors added yet"}</h3>
            <p>{search ? "Try another name, doctor ID or specialization." : "Add your first doctor to start managing doctor profiles."}</p>
            {!search && <button className="doctor-outline-button" onClick={() => setShowForm(true)}>＋ Add your first doctor</button>}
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
                    <td><span className="doctor-status">{doctor.status}</span></td>
                    <td><button className="doctor-view-button" type="button" title="View doctor details">View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showForm && (
        <div className="doctor-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeForm();
        }}>
          <section className="doctor-modal" role="dialog" aria-modal="true" aria-labelledby="doctor-form-title">
            <div className="doctor-modal-heading">
              <div><p className="doctor-eyebrow">DOCTOR PROFILE</p><h2 id="doctor-form-title">Add New Doctor</h2><p>Enter the doctor's personal and professional details.</p></div>
              <button type="button" className="doctor-close-button" onClick={closeForm} aria-label="Close">×</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="doctor-form-section">
                <h3>Personal Information</h3>
                <div className="doctor-form-grid">
                  <label className="doctor-photo-field">
                    <span>Profile Photo <small>(Optional)</small></span>
                    <label className="doctor-photo-upload">
                      {photo ? <img src={photo} alt="Doctor preview" /> : <span className="doctor-photo-placeholder">＋</span>}
                      <span>{photoName || "Upload photo"}</span>
                      <input type="file" accept="image/*" onChange={handlePhoto} />
                    </label>
                  </label>
                  <label>Full Name <b>*</b><input name="fullName" value={form.fullName} onChange={updateField} placeholder="Dr. Full Name" required /></label>
                  <label>Email Address <b>*</b><input name="email" type="email" value={form.email} onChange={updateField} placeholder="doctor@example.com" required /></label>
                  <label>Phone Number <b>*</b><input name="phone" type="tel" value={form.phone} onChange={updateField} placeholder="Enter phone number" required /></label>
                </div>
              </div>
              <div className="doctor-form-section">
                <h3>Professional Information</h3>
                <div className="doctor-form-grid">
                  <label>Qualification <b>*</b><input name="qualification" value={form.qualification} onChange={updateField} placeholder="e.g. BDS, MDS" required /></label>
                  <label>Specialization <b>*</b><input name="specialization" value={form.specialization} onChange={updateField} placeholder="e.g. Orthodontics" required /></label>
                  <label>Years of Experience <b>*</b><input name="experience" type="number" min="0" max="60" value={form.experience} onChange={updateField} placeholder="e.g. 5" required /></label>
                  <label>Medical Registration Number <b>*</b><input name="registrationNumber" value={form.registrationNumber} onChange={updateField} placeholder="Enter registration number" required /></label>
                  <label>Joining Date <b>*</b><input name="joiningDate" type="date" value={form.joiningDate} onChange={updateField} required /></label>
                </div>
              </div>
              <div className="doctor-form-section">
                <h3>Login Account</h3>
                <div className="doctor-form-grid">
                  <label>Username / Email<input value={form.email} readOnly placeholder="Enter email above" /></label>
                  <label>Temporary Password <b>*</b><input name="temporaryPassword" type="password" value={form.temporaryPassword} onChange={updateField} minLength="8" placeholder="Set temporary password" required /></label>
                </div>
                <p className="doctor-form-note">Login role will be set to DOCTOR. The doctor must change this temporary password on first login.</p>
              </div>
              <div className="doctor-modal-actions">
                <button type="button" className="doctor-cancel-button" onClick={closeForm}>Cancel</button>
                <button type="submit" className="doctor-primary-button">Create Doctor Profile</button>
              </div>
            </form>
          </section>
        </div>
      )}
      <p className="doctor-dev-note">UI preview only — doctor records are currently held in page state. Database and login integration will be added next.</p>
    </section>
  );
}

export default DoctorManagement;
