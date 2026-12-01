import {
  Users, CalendarDays, CheckCircle2, Clock3, IndianRupee,
  ClipboardList, UserRound
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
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
    subtitle: "Here is what is happening at your clinic today.",
    stats: [
      ["Total Patients", "Registered patient records", "patients"],
      ["Today's Appointments", "Visits scheduled for today", "appointments"],
      ["Completed Treatments", "Treatments completed today", "completed"],
      ["Pending Payments", "Outstanding patient balances", "pending"],
      ["Today's Revenue", "Payments collected today", "revenue"]
    ],
    primaryTitle: "Upcoming appointments",
    primaryDescription: "The next scheduled clinic visits will appear here.",
    primaryIcon: "appointments",
    secondaryTitle: "Recent patients",
    secondaryDescription: "The latest patient registrations will appear here.",
    secondaryIcon: "people"
  },
  RECEPTIONIST: {
    subtitle: "Manage today's patient visits and front-desk activities.",
    stats: [
      ["Today's Appointments", "Visits scheduled for today", "appointments"],
      ["Waiting Patients", "Patients checked in", "pending"],
      ["New Registrations", "Patients registered today", "patients"],
      ["Payments Collected", "Payments received today", "revenue"]
    ],
    primaryTitle: "Today's appointment queue",
    primaryDescription: "Appointment times, patient check-ins and visit status will appear here.",
    primaryIcon: "appointments",
    secondaryTitle: "Recent registrations",
    secondaryDescription: "Patients recently registered at reception will appear here.",
    secondaryIcon: "people"
  },
  DOCTOR: {
    subtitle: "Your appointments and patient care overview.",
    stats: [
      ["Today's Appointments", "Your scheduled visits", "appointments"],
      ["Waiting Patients", "Patients checked in for you", "pending"],
      ["Completed Visits", "Consultations completed today", "completed"],
      ["Follow-ups", "Upcoming patient reviews", "pending"]
    ],
    primaryTitle: "My upcoming appointments",
    primaryDescription: "Your next patient visits and appointment status will appear here.",
    primaryIcon: "appointments",
    secondaryTitle: "My recent patients",
    secondaryDescription: "Patients you have recently consulted will appear here.",
    secondaryIcon: "people"
  }
};

function DashboardHome() {
  const { auth } = useAuth();
  const content = dashboardContent[auth?.role] || dashboardContent.ADMIN;
  const displayName = auth?.fullName || auth?.username || "there";

  return (
    <div className="dashboard-home">
      <div className="page-heading">
        <div>
          <p className="eyebrow">DENTALCARE ERP / {auth?.role || "WORKSPACE"}</p>
          <h1>Good day, {displayName}</h1>
          <p>{content.subtitle}</p>
        </div>
        <div className="today-chip">Today <strong>{new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</strong></div>
      </div>

      <section className="stats-grid" aria-label="Clinic summary">
        {content.stats.map(([label, note, icon]) => {
          const Icon = iconMap[icon];
          return (
            <article className="stat-card" key={label}>
              <div className="stat-top"><span>{label}</span><span className="stat-icon" aria-hidden="true"><Icon size={19} strokeWidth={1.9} /></span></div>
              <strong className="stat-value">—</strong>
              <p>{note}</p>
            </article>
          );
        })}
      </section>

      <section className="dashboard-panels">
        <article className="content-panel appointments-panel">
          <div className="panel-heading">
            <div><h2>{content.primaryTitle}</h2><p>{content.primaryDescription}</p></div>
            <span className="panel-symbol" aria-hidden="true">{(() => { const Icon = iconMap[content.primaryIcon]; return <Icon size={21} />; })()}</span>
          </div>
          <div className="table-empty-state">
            <span aria-hidden="true"><CalendarDays size={27} /></span>
            <strong>No appointment data available</strong>
            <p>Appointment information will appear after the Appointment Management module is connected.</p>
          </div>
        </article>

        <article className="content-panel recent-panel">
          <div className="panel-heading">
            <div><h2>{content.secondaryTitle}</h2><p>{content.secondaryDescription}</p></div>
            <span className="panel-symbol" aria-hidden="true"><UserRound size={21} /></span>
          </div>
          <div className="table-empty-state">
            <span aria-hidden="true"><Users size={27} /></span>
            <strong>No patient data available</strong>
            <p>Patient information will appear after the Patient Management module is connected.</p>
          </div>
        </article>
      </section>

      <section className="dashboard-footer-note">
        <strong>Clinic overview</strong>
        <span>Dashboard figures are populated from patient, appointment, treatment and payment records.</span>
      </section>
    </div>
  );
}

export default DashboardHome;
