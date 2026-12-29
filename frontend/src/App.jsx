import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/Login.jsx";
import Unauthorized from "./pages/Unauthorized.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import ReceptionDashboard from "./pages/reception/ReceptionDashboard.jsx";
import DoctorDashboard from "./pages/doctor/DoctorDashboard.jsx";
import DashboardHome from "./pages/DashboardHome.jsx";
import DoctorManagement from "./pages/admin/DoctorManagement.jsx";
import PatientManagement from "./pages/shared/PatientManagement.jsx";
import PatientProfile from "./pages/shared/PatientProfile.jsx";
import AppointmentManagement from "./pages/shared/AppointmentManagement.jsx";
import TreatmentManagement from "./pages/shared/TreatmentManagement.jsx";
import BillingManagement from "./pages/shared/BillingManagement.jsx";
import PaymentManagement from "./pages/shared/PaymentManagement.jsx";
import OutstandingManagement from "./pages/admin/OutstandingManagement.jsx";
import ReportsAnalytics from "./pages/admin/ReportsAnalytics.jsx";
import UserManagement from "./pages/admin/UserManagement.jsx";
import AuditLogs from "./pages/admin/AuditLogs.jsx";
import ClinicSettings from "./pages/admin/ClinicSettings.jsx";
import FollowUpManagement from "./pages/doctor/FollowUpManagement.jsx";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />
      <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
        <Route path="/admin" element={<AdminDashboard />}>
          <Route index element={<DashboardHome />} />
          <Route path="doctors" element={<DoctorManagement />} />
          <Route path="patients" element={<PatientManagement />} />
          <Route path="patients/:patientId" element={<PatientProfile />} />
          <Route path="appointments" element={<AppointmentManagement />} />
          <Route path="treatments" element={<TreatmentManagement />} />
          <Route path="billing" element={<BillingManagement />} />
          <Route path="payments" element={<PaymentManagement />} />
          <Route path="outstanding" element={<OutstandingManagement />} />
          <Route path="reports" element={<ReportsAnalytics />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="audit-logs" element={<AuditLogs />} />
          <Route path="settings" element={<ClinicSettings />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute allowedRoles={["RECEPTIONIST"]} />}>
        <Route path="/reception" element={<ReceptionDashboard />}>
          <Route index element={<DashboardHome />} />
          <Route path="patients" element={<PatientManagement />} />
          <Route path="patients/:patientId" element={<PatientProfile />} />
          <Route path="appointments" element={<AppointmentManagement />} />
          <Route path="billing" element={<BillingManagement />} />
          <Route path="payments" element={<PaymentManagement />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute allowedRoles={["DOCTOR"]} />}>
        <Route path="/doctor" element={<DoctorDashboard />}>
          <Route index element={<DashboardHome />} />
          <Route path="patients" element={<PatientManagement />} />
          <Route path="patients/:patientId" element={<PatientProfile />} />
          <Route path="appointments" element={<AppointmentManagement />} />
          <Route path="treatments" element={<TreatmentManagement />} />
          <Route path="follow-ups" element={<FollowUpManagement />} />
        </Route>
      </Route>
      <Route path="/unauthorized" element={<Unauthorized />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
