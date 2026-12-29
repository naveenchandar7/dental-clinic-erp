import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Stethoscope } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { createFirstAdmin, getAdminSetupStatus, getDemoUsers } from "../services/authService.js";
import "./Login.css";

const rolePaths = {
  ADMIN: "/admin",
  RECEPTIONIST: "/reception",
  DOCTOR: "/doctor",
};

function Login() {
  const { auth, login, demoLogin } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [setupRequired, setSetupRequired] = useState(false);
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [demoUsers, setDemoUsers] = useState([]);
  const [fullName, setFullName] = useState("");
  const [setupUsername, setSetupUsername] = useState("");
  const [setupPassword, setSetupPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [setupMessage, setSetupMessage] = useState("");

  useEffect(() => {
    let active = true;
    getAdminSetupStatus()
      .then((data) => {
        if (active) setSetupRequired(Boolean(data.setupRequired));
        if (!data.setupRequired) {
          getDemoUsers()
            .then((demo) => {
              if (active && demo.enabled && Array.isArray(demo.users)) setDemoUsers(demo.users);
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Unable to check administrator setup status.");
      })
      .finally(() => {
        if (active) setCheckingSetup(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (auth?.token && rolePaths[auth.role]) {
    return <Navigate to={rolePaths[auth.role]} replace />;
  }

  const handleSetupSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSetupMessage("");

    if (setupPassword !== confirmPassword) {
      setError("Password and confirm password do not match.");
      return;
    }

    setLoading(true);
    try {
      const result = await createFirstAdmin({
        fullName: fullName.trim(),
        username: setupUsername.trim(),
        password: setupPassword,
        confirmPassword,
      });
      setSetupRequired(false);
      setSetupMessage(result.message || "Administrator account created successfully. Please sign in.");
      setUsername(setupUsername.trim());
      setFullName("");
      setSetupUsername("");
      setSetupPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(err.message || "Unable to create administrator account.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!username.trim() || !password) {
      setError("Please enter your username/email and password.");
      return;
    }
    setLoading(true);

    try {
      const user = await login(username.trim(), password);
      setPassword("");
      setShowPassword(false);

      if (rolePaths[user.role]) {
        navigate(rolePaths[user.role], { replace: true });
      } else {
        setError("Your account does not have a supported role.");
      }
    } catch (err) {
      setError(err.message || "Unable to sign in. Please check your credentials and try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-left">
        <div className="brand">
          <div className="brand-icon"><Stethoscope size={24} strokeWidth={1.9} /></div>
          <span>DentalCare ERP</span>
        </div>
        <div className="welcome-content">
          <span className="welcome-tag">CLINIC MANAGEMENT SYSTEM</span>
          <h1>Smarter Care.<br />Better Smiles.</h1>
          <p>Manage patients, appointments, treatments and billing — all in one place.</p>
        </div>
        <div className="left-footer">Secure Clinic Management Platform</div>
      </div>

      <div className="login-right">
        <div className="login-card">
          <div className="mobile-brand">
            <div className="brand-icon"><Stethoscope size={22} strokeWidth={1.9} /></div>
            DentalCare ERP
          </div>
          {checkingSetup ? (
            <>
              <h2>Checking setup...</h2>
              <p className="login-subtitle">Checking whether an administrator account exists.</p>
            </>
          ) : setupRequired ? (
            <>
              <h2>First-time Setup</h2>
              <p className="login-subtitle">Create the clinic's first administrator account.</p>
              <form noValidate onSubmit={handleSetupSubmit}>
                <label htmlFor="setup-full-name">Full Name</label>
                <input id="setup-full-name" type="text" required maxLength="120" placeholder="Enter administrator full name" value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" />

                <label htmlFor="setup-username">Username or Email</label>
                <input id="setup-username" type="text" required maxLength="254" placeholder="Choose a username or enter an email" value={setupUsername} onChange={(event) => setSetupUsername(event.target.value)} autoComplete="username" />

                <label htmlFor="setup-password">Password</label>
                <input id="setup-password" type="password" required minLength="7" placeholder="At least 7 characters" value={setupPassword} onChange={(event) => setSetupPassword(event.target.value)} autoComplete="new-password" />

                <label htmlFor="confirm-password">Confirm Password</label>
                <input id="confirm-password" type="password" required placeholder="Re-enter password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" />

                {error && <p className="form-error" role="alert">{error}</p>}
                <button type="submit" disabled={loading}>
                  {loading ? "Creating Admin..." : <>Create Admin <ArrowRight size={17} /></>}
                </button>
              </form>
            </>
          ) : (
            <>
          <h2>Welcome Back!</h2>
          <p className="login-subtitle">Please login to your account</p>

          <form noValidate onSubmit={handleSubmit}>
            <label htmlFor="username">Username or Email</label>
            <input
              id="username"
              type="text"
              placeholder="Enter your username or email"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="username"
            />

            <label htmlFor="password">Password</label>
            <div className="password-field">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            {error && <p className="form-error" role="alert">{error}</p>}
            <button type="submit" disabled={loading}>
              {loading ? "Signing in..." : <>Sign In <ArrowRight size={17} /></>}
            </button>
          </form>

          {demoUsers.length > 0 && (
            <div className="demo-login-box">
              <span className="demo-login-label">QUICK DEMO LOGIN</span>
              <div className="demo-login-grid">
                {demoUsers.map((u) => (
                  <button
                    key={u.username}
                    type="button"
                    className="demo-login-btn"
                    disabled={loading}
                    onClick={async () => {
                      setError("");
                      setLoading(true);
                      try {
                        const loggedIn = await demoLogin(u.username);
                        if (rolePaths[loggedIn.role]) navigate(rolePaths[loggedIn.role], { replace: true });
                      } catch (err) {
                        setError(err.message || "Quick demo login failed.");
                      } finally {
                        setLoading(false);
                      }
                    }}
                  >
                    <strong>{u.role === "DOCTOR" ? `Dr. ${u.fullName}` : u.fullName}</strong>
                    <small>{u.role}</small>
                  </button>
                ))}
              </div>
            </div>
          )}

          {setupMessage && <p className="setup-success" role="status">{setupMessage}</p>}
          <p className="forgot-note">Forgot password? Contact your administrator.</p>
          <p className="security-note"><LockKeyhole size={15} /> Your account is protected with secure authentication.</p>
            </>
          )}
          <div className="login-footer">© 2026 DentalCare ERP. All rights reserved.</div>
        </div>
      </div>
    </div>
  );
}

export default Login;
