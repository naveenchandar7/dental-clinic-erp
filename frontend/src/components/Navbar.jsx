import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import "./Navbar.css";

function Navbar({ onToggleSidebar }) {
  const { auth, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      navigate("/", { replace: true });
      setLoggingOut(false);
    }
  };

  const displayName = auth?.fullName || auth?.username || "User";

  return (
    <header className="dashboard-header">
      <div className="header-left">
        <button className="sidebar-toggle" onClick={onToggleSidebar} aria-label="Toggle sidebar">☰</button>
        <div className="brand">
          <div className="brand-icon">✚</div>
          <span>DentalCare ERP</span>
        </div>
      </div>
      <div className="navbar-user">
        <div className="user-avatar">{displayName.charAt(0).toUpperCase()}</div>
        <div className="user-details">
          <strong>{displayName}</strong>
          <span>{auth?.role}</span>
        </div>
        <button onClick={handleLogout} disabled={loggingOut} className="logout-button">
          {loggingOut ? "Signing out..." : "Logout"}
        </button>
      </div>
    </header>
  );
}

export default Navbar;
