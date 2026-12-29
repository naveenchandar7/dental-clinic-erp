import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { UserCog, Plus, Search, Pencil, KeyRound, Power, X } from "lucide-react";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "../shared/ErpModule.css";

async function apiRequest(path, options = {}) {
  const res = await authenticatedFetch(`${API_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.detail || data.message || data.error || `Request failed (${res.status})`);
    err.fieldErrors = data.fieldErrors || {};
    throw err;
  }
  return data;
}

function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ fullName: "", username: "", password: "", role: "RECEPTIONIST" });
  const [editUser, setEditUser] = useState(null);
  const [editForm, setEditForm] = useState({ fullName: "", role: "RECEPTIONIST", active: true });
  const [resetUser, setResetUser] = useState(null);
  const [newPassword, setNewPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const fetchUsers = useCallback(() => apiRequest("/api/admin/users"), []);

  useEffect(() => {
    let cancelled = false;
    fetchUsers()
      .then((data) => {
        if (cancelled) return;
        setUsers(data);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [fetchUsers]);

  const reload = async () => {
    setLoading(true);
    try {
      setUsers(await fetchUsers());
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "ALL" && u.role !== roleFilter) return false;
      if (!term) return true;
      return u.fullName.toLowerCase().includes(term)
        || u.username.toLowerCase().includes(term)
        || (u.linkedDoctorName || "").toLowerCase().includes(term);
    });
  }, [users, search, roleFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!createForm.fullName.trim()) errs.fullName = "Full name is required";
    if (!createForm.username.trim() || createForm.username.trim().length < 3) errs.username = "Username must be at least 3 characters";
    if (!createForm.password || createForm.password.length < 8) errs.password = "Password must be at least 8 characters";
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }

    setSaving(true);
    setFieldErrors({});
    try {
      const created = await apiRequest("/api/admin/users", { method: "POST", body: JSON.stringify(createForm) });
      setSuccess(`User ${created.username} created successfully.`);
      setCreateOpen(false);
      await reload();
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editForm.fullName.trim()) { setFieldErrors({ fullName: "Full name is required" }); return; }
    setSaving(true);
    setFieldErrors({});
    try {
      const updated = await apiRequest(`/api/admin/users/${editUser.id}`, { method: "PUT", body: JSON.stringify(editForm) });
      setSuccess(`User ${updated.username} updated.`);
      setEditUser(null);
      await reload();
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (user) => {
    const next = !user.active;
    if (!window.confirm(`${next ? "Activate" : "Deactivate"} user ${user.username}?`)) return;
    try {
      await apiRequest(`/api/admin/users/${user.id}/status`, { method: "PATCH", body: JSON.stringify({ active: next }) });
      setSuccess(`User ${user.username} ${next ? "activated" : "deactivated"}.`);
      await reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 8) {
      setFieldErrors({ newPassword: "Password must be at least 8 characters" });
      return;
    }
    setSaving(true);
    try {
      await apiRequest(`/api/admin/users/${resetUser.id}/reset-password`, {
        method: "PATCH",
        body: JSON.stringify({ newPassword }),
      });
      setSuccess(`Password reset for ${resetUser.username}.`);
      setResetUser(null);
      setNewPassword("");
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="erp-page">
      <div className="erp-heading">
        <div>
          <p className="erp-eyebrow">ADMINISTRATION</p>
          <h1>User Management</h1>
          <span className="erp-subtitle">Manage system accounts, roles, activation status, and password resets.</span>
        </div>
        <div className="erp-actions-row">
          <Link to="/admin/doctors" className="erp-btn-secondary" style={{ textDecoration: "none" }}>
            Doctors
          </Link>
          <span className="erp-btn-primary" style={{ cursor: "default" }}>
            All Staff Accounts
          </span>
          <button
            className="erp-btn-primary"
            onClick={() => {
            setCreateForm({ fullName: "", username: "", password: "", role: "RECEPTIONIST" });
            setFieldErrors({});
            setCreateOpen(true);
          }}
        >
          <Plus size={18} /> Create User
        </button>
        </div>
      </div>

      {success && <div className="erp-alert erp-alert-success"><span>{success}</span><button className="erp-modal-close" onClick={() => setSuccess("")}><X size={16} /></button></div>}
      {error && <div className="erp-alert erp-alert-error"><span>{error}</span><button className="erp-modal-close" onClick={() => setError("")}><X size={16} /></button></div>}

      <div className="erp-stats">
        <article className="erp-stat-card"><UserCog size={24} /><span>Total Users</span><strong>{users.length}</strong></article>
        <article className="erp-stat-card"><UserCog size={24} /><span>Active Users</span><strong>{users.filter((u) => u.active).length}</strong></article>
        <article className="erp-stat-card"><UserCog size={24} /><span>Doctor Accounts</span><strong>{users.filter((u) => u.role === "DOCTOR").length}</strong></article>
      </div>

      <div className="erp-card">
        <div className="erp-toolbar">
          <div className="erp-search">
            <Search size={16} />
            <input placeholder="Search by name, username, or linked doctor..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="erp-filter-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="ALL">All Roles</option>
            <option value="ADMIN">Admin</option>
            <option value="RECEPTIONIST">Receptionist</option>
            <option value="DOCTOR">Doctor</option>
          </select>
        </div>

        {loading ? (
          <div className="erp-empty">Loading users...</div>
        ) : filtered.length === 0 ? (
          <div className="erp-empty">No users found.</div>
        ) : (
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead>
                <tr><th>Full Name</th><th>Username</th><th>Role</th><th>Linked Doctor</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {filtered.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.fullName}</strong></td>
                    <td>{u.username}</td>
                    <td><span className="erp-badge erp-badge-info">{u.role}</span></td>
                    <td>{u.linkedDoctorId ? `${u.linkedDoctorName} (${u.linkedDoctorId})` : "-"}</td>
                    <td>
                      <span className={`erp-badge ${u.active ? "erp-badge-success" : "erp-badge-danger"}`}>
                        {u.active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      {u.role === "DOCTOR" || u.linkedDoctorId ? (
                        <Link to="/admin/doctors" className="erp-badge erp-badge-neutral" style={{ textDecoration: "none" }}>
                          Managed in Doctor Management
                        </Link>
                      ) : (
                        <div className="erp-actions-row">
                          <button className="erp-btn-sm" onClick={() => { setEditUser(u); setEditForm({ fullName: u.fullName, role: u.role, active: u.active }); setFieldErrors({}); }}>
                            <Pencil size={14} /> Edit
                          </button>
                          <button className="erp-btn-sm" onClick={() => { setResetUser(u); setNewPassword(""); setFieldErrors({}); }}>
                            <KeyRound size={14} /> Reset Password
                          </button>
                          <button className="erp-btn-sm" onClick={() => handleToggleActive(u)}>
                            <Power size={14} /> {u.active ? "Deactivate" : "Activate"}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {createOpen && (
        <div className="erp-modal-backdrop">
          <div className="erp-modal">
            <header>
              <div><p className="erp-eyebrow">NEW USER</p><h2>Create System User</h2></div>
              <button className="erp-modal-close" onClick={() => setCreateOpen(false)}><X size={20} /></button>
            </header>
            <form noValidate onSubmit={handleCreate}>
              <div className="erp-modal-body">
                <div className="erp-form-grid">
                  <div className="erp-field">
                    <label>Full Name *</label>
                    <input value={createForm.fullName} aria-invalid={!!fieldErrors.fullName} onChange={(e) => { setCreateForm({ ...createForm, fullName: e.target.value }); setFieldErrors((p) => ({ ...p, fullName: "" })); }} />
                    {fieldErrors.fullName && <span className="erp-field-error">{fieldErrors.fullName}</span>}
                  </div>
                  <div className="erp-field">
                    <label>Username / Email *</label>
                    <input value={createForm.username} aria-invalid={!!fieldErrors.username} onChange={(e) => { setCreateForm({ ...createForm, username: e.target.value }); setFieldErrors((p) => ({ ...p, username: "" })); }} />
                    {fieldErrors.username && <span className="erp-field-error">{fieldErrors.username}</span>}
                  </div>
                  <div className="erp-field">
                    <label>Password *</label>
                    <input type="password" value={createForm.password} aria-invalid={!!fieldErrors.password} onChange={(e) => { setCreateForm({ ...createForm, password: e.target.value }); setFieldErrors((p) => ({ ...p, password: "" })); }} />
                    {fieldErrors.password && <span className="erp-field-error">{fieldErrors.password}</span>}
                  </div>
                  <div className="erp-field">
                    <label>Role *</label>
                    <select value={createForm.role} aria-invalid={!!fieldErrors.role} onChange={(e) => { setCreateForm({ ...createForm, role: e.target.value }); setFieldErrors((p) => ({ ...p, role: "" })); }}>
                      <option value="RECEPTIONIST">Receptionist</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                    {fieldErrors.role && <span className="erp-field-error">{fieldErrors.role}</span>}
                  </div>
                </div>
                <p style={{ marginTop: 12, fontSize: 12, color: "#78899a" }}>
                  Note: Doctor accounts are created through Doctor Management so they are linked to a Doctor profile.
                </p>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn-secondary" onClick={() => setCreateOpen(false)}>Cancel</button>
                <button type="submit" className="erp-btn-primary" disabled={saving}>{saving ? "Creating..." : "Create User"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {editUser && (
        <div className="erp-modal-backdrop">
          <div className="erp-modal">
            <header>
              <div><p className="erp-eyebrow">EDIT USER</p><h2>{editUser.username}</h2></div>
              <button className="erp-modal-close" onClick={() => setEditUser(null)}><X size={20} /></button>
            </header>
            <form noValidate onSubmit={handleUpdate}>
              <div className="erp-modal-body">
                <div className="erp-form-grid">
                  <div className="erp-field">
                    <label>Full Name *</label>
                    <input value={editForm.fullName} aria-invalid={!!fieldErrors.fullName} onChange={(e) => { setEditForm({ ...editForm, fullName: e.target.value }); setFieldErrors((p) => ({ ...p, fullName: "" })); }} />
                    {fieldErrors.fullName && <span className="erp-field-error">{fieldErrors.fullName}</span>}
                  </div>
                  <div className="erp-field">
                    <label>Role *</label>
                    <select
                      value={editForm.role}
                      disabled={Boolean(editUser.linkedDoctorId)}
                      aria-invalid={!!fieldErrors.role}
                      onChange={(e) => { setEditForm({ ...editForm, role: e.target.value }); setFieldErrors((p) => ({ ...p, role: "" })); }}
                    >
                      <option value="ADMIN">Admin</option>
                      <option value="RECEPTIONIST">Receptionist</option>
                      {editUser.linkedDoctorId && <option value="DOCTOR">Doctor</option>}
                    </select>
                    {fieldErrors.role && <span className="erp-field-error">{fieldErrors.role}</span>}
                  </div>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn-secondary" onClick={() => setEditUser(null)}>Cancel</button>
                <button type="submit" className="erp-btn-primary" disabled={saving}>{saving ? "Saving..." : "Save Changes"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {resetUser && (
        <div className="erp-modal-backdrop">
          <div className="erp-modal">
            <header>
              <div><p className="erp-eyebrow">SECURITY</p><h2>Reset Password for {resetUser.username}</h2></div>
              <button className="erp-modal-close" onClick={() => setResetUser(null)}><X size={20} /></button>
            </header>
            <form noValidate onSubmit={handleResetPassword}>
              <div className="erp-modal-body">
                <div className="erp-field">
                  <label>New Password (min 8 characters) *</label>
                  <input type="password" value={newPassword} aria-invalid={!!fieldErrors.newPassword} onChange={(e) => { setNewPassword(e.target.value); setFieldErrors((p) => ({ ...p, newPassword: "" })); }} />
                  {fieldErrors.newPassword && <span className="erp-field-error">{fieldErrors.newPassword}</span>}
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn-secondary" onClick={() => setResetUser(null)}>Cancel</button>
                <button type="submit" className="erp-btn-primary" disabled={saving}>{saving ? "Resetting..." : "Reset Password"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default UserManagement;
