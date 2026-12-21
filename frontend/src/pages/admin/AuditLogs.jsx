import { useCallback, useEffect, useState } from "react";
import { ClipboardList, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "../shared/ErpModule.css";

function AuditLogs() {
  const [data, setData] = useState({ items: [], total: 0, page: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(0);

  const loadLogs = useCallback(async (params) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.moduleFilter) qs.set("module", params.moduleFilter);
    if (params.actionFilter) qs.set("action", params.actionFilter);
    if (params.fromDate) qs.set("fromDate", params.fromDate);
    if (params.toDate) qs.set("toDate", params.toDate);
    qs.set("page", String(params.page));
    qs.set("size", "20");

    const res = await authenticatedFetch(`${API_URL}/api/admin/audit-logs?${qs.toString()}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.detail || json.message || "Failed to load audit logs");
    return json;
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadLogs({ search, moduleFilter, actionFilter, fromDate, toDate, page })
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
  }, [loadLogs, search, moduleFilter, actionFilter, fromDate, toDate, page]);

  return (
    <section className="erp-page">
      <div className="erp-heading">
        <div>
          <p className="erp-eyebrow">SECURITY & COMPLIANCE</p>
          <h1>Audit Logs</h1>
          <span className="erp-subtitle">Track authentication, billing, payment, user, and clinical actions across the clinic.</span>
        </div>
      </div>

      {error && <div className="erp-alert erp-alert-error">{error}</div>}

      <div className="erp-stats">
        <article className="erp-stat-card">
          <ClipboardList size={24} />
          <span>Matching Events</span>
          <strong>{data.total}</strong>
        </article>
      </div>

      <div className="erp-card">
        <div className="erp-toolbar">
          <div className="erp-search">
            <Search size={16} />
            <input
              placeholder="Search user, entity reference, or details..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
            />
          </div>
          <select className="erp-filter-select" value={moduleFilter} onChange={(e) => { setModuleFilter(e.target.value); setPage(0); }}>
            <option value="">All Modules</option>
            <option value="AUTH">Auth</option>
            <option value="BILLING">Billing</option>
            <option value="PAYMENT">Payment</option>
            <option value="USER">User</option>
            <option value="SETTINGS">Settings</option>
            <option value="FOLLOW_UP">Follow-up</option>
          </select>
          <select className="erp-filter-select" value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(0); }}>
            <option value="">All Actions</option>
            <option value="LOGIN">Login</option>
            <option value="LOGOUT">Logout</option>
            <option value="CREATE">Create</option>
            <option value="UPDATE">Update</option>
            <option value="CANCEL">Cancel</option>
            <option value="PAYMENT">Payment</option>
            <option value="STATUS_CHANGE">Status Change</option>
            <option value="PASSWORD_RESET">Password Reset</option>
          </select>
          <input className="erp-filter-input" type="date" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(0); }} />
          <input className="erp-filter-input" type="date" value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(0); }} />
        </div>

        {loading ? (
          <div className="erp-empty">Loading audit logs...</div>
        ) : data.items.length === 0 ? (
          <div className="erp-empty">No audit events found.</div>
        ) : (
          <>
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead>
                  <tr><th>Timestamp</th><th>User</th><th>Module</th><th>Action</th><th>Reference</th><th>Details</th></tr>
                </thead>
                <tbody>
                  {data.items.map((log) => (
                    <tr key={log.id}>
                      <td style={{ whiteSpace: "nowrap" }}>{log.createdAt?.replace("T", " ").slice(0, 19)}</td>
                      <td><strong>{log.username}</strong></td>
                      <td><span className="erp-badge erp-badge-neutral">{log.module}</span></td>
                      <td><span className="erp-badge erp-badge-info">{log.action}</span></td>
                      <td>{log.entityReference || "-"}</td>
                      <td>{log.details || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 20px", borderTop: "1px solid #eef3f6" }}>
              <span style={{ fontSize: 13, color: "#78899a" }}>
                Page {data.page + 1} of {Math.max(1, data.totalPages)} ({data.total} total)
              </span>
              <div className="erp-actions-row">
                <button className="erp-btn-sm" disabled={page <= 0} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft size={14} /> Prev
                </button>
                <button className="erp-btn-sm" disabled={page + 1 >= data.totalPages} onClick={() => setPage((p) => p + 1)}>
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default AuditLogs;
