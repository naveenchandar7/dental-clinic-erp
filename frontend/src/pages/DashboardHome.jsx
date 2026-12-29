import { useEffect, useState } from "react";
import {
  Users, CalendarDays, CheckCircle2, Clock3, IndianRupee,
  ClipboardList, UserRound
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { API_URL, authenticatedFetch } from "../services/authService.js";
import "./DashboardHome.css";

const iconMap = {
  patients: Users,
  appointments: CalendarDays,
  completed: CheckCircle2,
  pending: Clock3,
  revenue: IndianRupee,
  records: ClipboardList,
  people: UserRound
};

const dashboardContent = {
  ADMIN: {
    endpoint: "/api/admin/dashboard",
    subtitle: "Here is what is happening at your clinic today.",
    primaryTitle: "Upcoming appointments",
    primaryDescription: "The next scheduled clinic visits.",
    primaryIcon: "appointments",
    secondaryTitle: "Recent patients",
    secondaryDescription: "The latest patient registrations.",
    secondaryIcon: "people"
  },
  RECEPTIONIST: {
    endpoint: "/api/reception/dashboard",
    subtitle: "Manage today's patient visits and front-desk activities.",
    primaryTitle: "Today's appointment queue",
    primaryDescription: "Appointment times, patient check-ins and visit status.",
    primaryIcon: "appointments",
    secondaryTitle: "Recent registrations",
    secondaryDescription: "Patients recently registered at reception.",
    secondaryIcon: "people"
  },
  DOCTOR: {
    endpoint: "/api/doctor/dashboard",
    subtitle: "Your appointments and patient care overview.",
    primaryTitle: "My upcoming appointments",
    primaryDescription: "Your next patient visits and appointment status.",
    primaryIcon: "appointments",
    secondaryTitle: "Clinic summary",
    secondaryDescription: "Your active clinical schedule.",
    secondaryIcon: "people"
  }
};

function formatTime12Hour(value) {
  if (!value) return "";
  const [hour, minute] = value.split(":").map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return value;
  const suffix = hour >= 12 ? "PM" : "AM";
  return `${hour % 12 || 12}:${String(minute).padStart(2, "0")} ${suffix}`;
}

function formatStatusLabel(status) {
  switch (status) {
    case "CHECKED_IN": return "Checked In";
    case "IN_CONSULTATION": return "In Consultation";
    case "NO_SHOW": return "No Show";
    default: return status ? status.charAt(0) + status.slice(1).toLowerCase() : "";
  }
}

function formatStatValue(stat) {
  if (stat.isCurrency) {
    return `₹${Number(stat.value || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return String(stat.value ?? 0);
}

function DashboardHome() {
  const { auth } = useAuth();
  const role = auth?.role || "ADMIN";
  const content = dashboardContent[role] || dashboardContent.ADMIN;
  const displayName = auth?.fullName || auth?.username || "there";

  const [data, setData] = useState({ stats: [], upcomingAppointments: [], recentPatients: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    authenticatedFetch(`${API_URL}${content.endpoint}`)
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(json.detail || json.message || "Failed to load dashboard");
        return json;
      })
      .then((json) => {
        if (cancelled) return;
        setData(json);
        setError("");
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [content.endpoint]);

  const PrimaryIcon = iconMap[content.primaryIcon];

  return (
    <div className="dashboard-home">
      <div className="page-heading">
        <div>
          <p className="eyebrow">DENTALCARE ERP / {role}</p>
          <h1>Good day, {displayName}</h1>
          <p>{content.subtitle}</p>
        </div>
        <div className="today-chip">Today <strong>{new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</strong></div>
      </div>

      {error && (
        <div style={{ padding: "12px 16px", marginBottom: 16, borderRadius: 8, background: "#fef3f2", color: "#b42318", border: "1px solid #fecdca" }}>
          {error}
        </div>
      )}

      <section className="stats-grid" aria-label="Clinic summary">
        {loading ? (
          <article className="stat-card"><strong className="stat-value">...</strong><p>Loading clinic summary</p></article>
        ) : (
          (data.stats || []).map((stat) => {
            const Icon = iconMap[stat.icon] || CalendarDays;
            return (
              <article className="stat-card" key={stat.label}>
                <div className="stat-top"><span>{stat.label}</span><span className="stat-icon" aria-hidden="true"><Icon size={19} strokeWidth={1.9} /></span></div>
                <strong className="stat-value">{formatStatValue(stat)}</strong>
                <p>{stat.subtitle}</p>
              </article>
            );
          })
        )}
      </section>

      <section className="dashboard-panels">
        <article className="content-panel appointments-panel">
          <div className="panel-heading">
            <div><h2>{content.primaryTitle}</h2><p>{content.primaryDescription}</p></div>
            <span className="panel-symbol" aria-hidden="true"><PrimaryIcon size={21} /></span>
          </div>
          {loading ? (
            <div className="table-empty-state"><p>Loading appointments...</p></div>
          ) : (data.upcomingAppointments || []).length === 0 ? (
            <div className="table-empty-state">
              <span aria-hidden="true"><CalendarDays size={27} /></span>
              <strong>No upcoming appointments</strong>
              <p>Scheduled visits will appear here once booked.</p>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: "left", color: "#78899a", borderBottom: "1px solid #eef3f6" }}>
                    <th style={{ padding: "8px 10px" }}>Date & Time</th>
                    <th style={{ padding: "8px 10px" }}>Patient</th>
                    <th style={{ padding: "8px 10px" }}>Doctor</th>
                    <th style={{ padding: "8px 10px" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.upcomingAppointments.map((a) => (
                    <tr key={a.appointmentId} style={{ borderBottom: "1px solid #f4f7f9" }}>
                      <td style={{ padding: "9px 10px" }}><strong>{a.appointmentDate}</strong> {formatTime12Hour(a.appointmentTime)}</td>
                      <td style={{ padding: "9px 10px" }}>{a.patientName}</td>
                      <td style={{ padding: "9px 10px" }}>{a.doctorName}</td>
                      <td style={{ padding: "9px 10px" }}>{formatStatusLabel(a.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>

        <article className="content-panel recent-panel">
          <div className="panel-heading">
            <div><h2>{content.secondaryTitle}</h2><p>{content.secondaryDescription}</p></div>
            <span className="panel-symbol" aria-hidden="true"><UserRound size={21} /></span>
          </div>
          {loading ? (
            <div className="table-empty-state"><p>Loading...</p></div>
          ) : (data.recentPatients || []).length === 0 ? (
            <div className="table-empty-state">
              <span aria-hidden="true"><Users size={27} /></span>
              <strong>{role === "DOCTOR" ? "Doctor workspace active" : "No recent patient registrations"}</strong>
              <p>{role === "DOCTOR" ? "Use the sidebar to view your appointments, patients, treatments, and follow-ups." : "Newly registered patients will appear here."}</p>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ textAlign: "left", color: "#78899a", borderBottom: "1px solid #eef3f6" }}>
                    <th style={{ padding: "8px 10px" }}>ID</th>
                    <th style={{ padding: "8px 10px" }}>Name</th>
                    <th style={{ padding: "8px 10px" }}>Phone</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentPatients.map((p) => (
                    <tr key={p.patientId} style={{ borderBottom: "1px solid #f4f7f9" }}>
                      <td style={{ padding: "9px 10px" }}><strong>{p.patientId}</strong></td>
                      <td style={{ padding: "9px 10px" }}>{p.fullName}</td>
                      <td style={{ padding: "9px 10px" }}>{p.phone}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </article>
      </section>

      <section className="dashboard-footer-note">
        <strong>Clinic overview</strong>
        <span>Dashboard figures are populated live from PostgreSQL patient, appointment, treatment, billing and payment records.</span>
      </section>
    </div>
  );
}

export default DashboardHome;
