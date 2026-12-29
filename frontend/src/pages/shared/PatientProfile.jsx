import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, ClipboardList, HeartPulse, Stethoscope, UserRound } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "./PatientProfile.css";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const formatCurrency = (value) => {
  if (value === null || value === undefined) return "—";
  return `₹${Number(value).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

function PatientProfile() {
  const { patientId } = useParams();
  const { auth } = useAuth();
  const role = auth?.role || "";
  const workspace = role === "ADMIN" ? "admin" : role === "RECEPTIONIST" ? "reception" : "doctor";
  const canViewClinical = role === "ADMIN" || role === "DOCTOR";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("appointments");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    authenticatedFetch(`${API_URL}/api/${workspace}/patients/${encodeURIComponent(patientId)}/history`)
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(body.message || body.error || "Unable to load patient profile.");
        if (active) setData(body);
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to load patient profile.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [patientId, workspace]);

  if (loading) {
    return (
      <section className="patient-profile-page">
        <div className="patient-profile-card patient-profile-empty">Loading patient profile...</div>
      </section>
    );
  }

  if (error || !data) {
    return (
      <section className="patient-profile-page">
        <p className="patient-profile-error" role="alert">{error || "Patient not found."}</p>
        <Link to={`/${workspace}/patients`} className="patient-back-button">
          <ArrowLeft size={16} /> Back to Patients
        </Link>
      </section>
    );
  }

  const { patient, appointments = [], treatments = [], followUps = [] } = data;

  return (
    <section className="patient-profile-page">
      <div className="patient-profile-heading">
        <div>
          <p className="patient-profile-eyebrow">PATIENT PROFILE</p>
          <h1>{patient.fullName} ({patient.patientId})</h1>
          <p className="patient-profile-subtitle">
            Phone: {patient.phone}{patient.email ? ` · ${patient.email}` : ""}
          </p>
        </div>
        <Link to={`/${workspace}/patients`} className="patient-back-button">
          <ArrowLeft size={16} /> Back to Patients
        </Link>
      </div>

      <div className="patient-profile-card">
        <div className="patient-profile-card-header">
          <h2><UserRound size={16} /> Patient Information</h2>
        </div>
        <div className="patient-profile-grid">
          <div><label>Patient ID</label><span>{patient.patientId}</span></div>
          <div><label>Phone</label><span>{patient.phone}</span></div>
          <div><label>Email</label><span>{patient.email || "—"}</span></div>
          <div><label>Gender</label><span>{patient.gender || "—"}</span></div>
          <div><label>Date of Birth</label><span>{formatDate(patient.dateOfBirth)}</span></div>
          <div><label>Blood Group</label><span>{patient.bloodGroup || "—"}</span></div>
          <div><label>Address</label><span>{patient.address || "—"}</span></div>
          <div><label>Allergies</label><span>{patient.allergies || "None recorded"}</span></div>
          <div><label>Medical History</label><span>{patient.medicalConditions || "None recorded"}</span></div>
        </div>
      </div>

      <div className="patient-profile-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "appointments"}
          className={`patient-tab-btn ${tab === "appointments" ? "active" : ""}`}
          onClick={() => setTab("appointments")}
        >
          <Calendar size={15} /> Appointments ({appointments.length})
        </button>
        {canViewClinical && (
          <button
            type="button"
            role="tab"
            aria-selected={tab === "treatments"}
            className={`patient-tab-btn ${tab === "treatments" ? "active" : ""}`}
            onClick={() => setTab("treatments")}
          >
            <Stethoscope size={15} /> Treatments ({treatments.length})
          </button>
        )}
        <button
          type="button"
          role="tab"
          aria-selected={tab === "followups"}
          className={`patient-tab-btn ${tab === "followups" ? "active" : ""}`}
          onClick={() => setTab("followups")}
        >
          <HeartPulse size={15} /> Follow-ups ({followUps.length})
        </button>
      </div>

      {tab === "appointments" && (
        <div className="patient-profile-card">
          <div className="patient-profile-table-wrap">
            <table className="patient-profile-table">
              <thead>
                <tr>
                  <th>Code</th><th>Date</th><th>Time</th><th>Doctor</th><th>Reason</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {appointments.length === 0 ? (
                  <tr><td colSpan={6} className="patient-table-empty">No appointments found for this patient.</td></tr>
                ) : appointments.map((a) => (
                  <tr key={a.appointmentId}>
                    <td><strong>{a.appointmentId}</strong></td>
                    <td>{formatDate(a.appointmentDate)}</td>
                    <td>{a.appointmentTime ? String(a.appointmentTime).slice(0, 5) : "—"}</td>
                    <td>{a.doctorName}</td>
                    <td>{a.reason || "—"}</td>
                    <td><span className={`patient-status-pill status-${String(a.status).toLowerCase()}`}>{a.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "treatments" && canViewClinical && (
        <div className="patient-profile-card">
          <div className="patient-profile-table-wrap">
            <table className="patient-profile-table">
              <thead>
                <tr>
                  <th>Code</th><th>Date</th><th>Procedure</th><th>Doctor</th><th>Diagnosis</th><th>Amount</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {treatments.length === 0 ? (
                  <tr><td colSpan={7} className="patient-table-empty">No treatment records found for this patient.</td></tr>
                ) : treatments.map((t) => (
                  <tr key={t.treatmentId}>
                    <td><strong>{t.treatmentId}</strong></td>
                    <td>{formatDate(t.treatmentDate)}</td>
                    <td><strong>{t.procedureName}</strong></td>
                    <td>{t.doctorName}</td>
                    <td>{t.diagnosis || "—"}</td>
                    <td>{formatCurrency(t.amount)}</td>
                    <td><span className={`patient-status-pill status-${String(t.status).toLowerCase()}`}>{t.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "followups" && (
        <div className="patient-profile-card">
          <div className="patient-profile-table-wrap">
            <table className="patient-profile-table">
              <thead>
                <tr>
                  <th>Code</th><th>Follow-up Date</th><th>Doctor</th><th>Reason</th><th>Notes</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {followUps.length === 0 ? (
                  <tr><td colSpan={6} className="patient-table-empty">No follow-ups recorded for this patient.</td></tr>
                ) : followUps.map((f) => (
                  <tr key={f.followUpId}>
                    <td><strong>{f.followUpId}</strong></td>
                    <td>{formatDate(f.followUpDate)}</td>
                    <td>{f.doctorName}</td>
                    <td>{f.reason}</td>
                    <td>{f.notes || "—"}</td>
                    <td><span className={`patient-status-pill status-${String(f.status).toLowerCase()}`}>{f.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export default PatientProfile;
