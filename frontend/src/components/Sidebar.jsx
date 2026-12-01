import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, Users, CalendarDays, Stethoscope, BriefcaseMedical,
  ReceiptText, ArrowLeftRight, Clock3, ChartNoAxesCombined, UserCog,
  ClipboardList, Settings
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./Sidebar.css";

const iconMap = {
  dashboard: LayoutDashboard,
  patients: Users,
  appointments: CalendarDays,
  doctors: Stethoscope,
  treatments: BriefcaseMedical,
  billing: ReceiptText,
  payments: ArrowLeftRight,
  outstanding: Clock3,
  reports: ChartNoAxesCombined,
  users: UserCog,
  audit: ClipboardList,
  settings: Settings
};

const menus = {
  ADMIN: [
    { section: "OVERVIEW", items: [{ label: "Dashboard", path: "/admin", icon: "dashboard", end: true }] },
    { section: "CLINIC OPERATIONS", items: [
      { label: "Patients", path: "/admin/patients", icon: "patients" },
      { label: "Appointments", path: "/admin/appointments", icon: "appointments" },
      { label: "Doctor Management", path: "/admin/doctors", icon: "doctors" },
      { label: "Treatments", path: "/admin/treatments", icon: "treatments" }
    ]},
    { section: "FINANCE", items: [
      { label: "Billing & Invoices", path: "/admin/billing", icon: "billing" },
      { label: "Payment History", path: "/admin/payments", icon: "payments" },
      { label: "Outstanding Payments", path: "/admin/outstanding", icon: "outstanding" }
    ]},
    { section: "ADMINISTRATION", items: [
      { label: "Reports & Analytics", path: "/admin/reports", icon: "reports" },
      { label: "User Management", path: "/admin/users", icon: "users" },
      { label: "Audit Logs", path: "/admin/audit-logs", icon: "audit" },
      { label: "Settings", path: "/admin/settings", icon: "settings" }
    ]}
  ],
  RECEPTIONIST: [
    { section: "WORKSPACE", items: [
      { label: "Dashboard", path: "/reception", icon: "dashboard", end: true },
      { label: "Patients", path: "/reception/patients", icon: "patients" },
      { label: "Appointments", path: "/reception/appointments", icon: "appointments" },
      { label: "Billing & Payments", path: "/reception/billing", icon: "billing" },
      { label: "Payment History", path: "/reception/payments", icon: "payments" }
    ]}
  ],
  DOCTOR: [
    { section: "CLINICAL WORKSPACE", items: [
      { label: "Dashboard", path: "/doctor", icon: "dashboard", end: true },
      { label: "My Appointments", path: "/doctor/appointments", icon: "appointments" },
      { label: "My Patients", path: "/doctor/patients", icon: "patients" },
      { label: "Treatment Records", path: "/doctor/treatments", icon: "treatments" },
      { label: "Follow-ups", path: "/doctor/follow-ups", icon: "outstanding" }
    ]}
  ]
};

function Sidebar({ collapsed }) {
  const { auth } = useAuth();
  const sections = menus[auth?.role] || [];

  return (
    <aside className={`sidebar ${collapsed ? "collapsed" : ""}`}>
      {sections.map((section) => (
        <div className="sidebar-section" key={section.section}>
          {!collapsed && <h3>{section.section}</h3>}
          <nav>
            {section.items.map((item) => {
              const Icon = iconMap[item.icon];
              return (
                <NavLink key={item.path} to={item.path} end={item.end}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}>
                  <span className="nav-icon"><Icon size={19} strokeWidth={1.9} /></span>
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>
        </div>
      ))}
    </aside>
  );
}

export default Sidebar;
