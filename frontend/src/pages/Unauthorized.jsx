import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const dashboardPaths = {
  ADMIN: "/admin",
  RECEPTIONIST: "/reception",
  DOCTOR: "/doctor",
};

function Unauthorized() {
  const { auth } = useAuth();
  const dashboardPath = dashboardPaths[auth?.role];

  return (
    <main className="unauthorized-page">
      <h1>403 - Access Denied</h1>
      <p>You do not have permission to access this page.</p>
      {dashboardPath ? (
        <Link to={dashboardPath}>Back to Dashboard</Link>
      ) : (
        <Link to="/">Return to login</Link>
      )}
    </main>
  );
}

export default Unauthorized;
