import { useCallback, useEffect, useState } from "react";
import { Clock3, IndianRupee, ReceiptText, Search, Users } from "lucide-react";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "../shared/ErpModule.css";

function formatCurrency(val) {
  return `₹${Number(val || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function OutstandingManagement() {
  const [data, setData] = useState({ totalBilled: 0, totalPaid: 0, totalOutstanding: 0, billCount: 0, bills: [], patientSummaries: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("bills");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const loadOutstanding = useCallback(async (params) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.status) qs.set("status", params.status);
    if (params.fromDate) qs.set("fromDate", params.fromDate);
    if (params.toDate) qs.set("toDate", params.toDate);
    const res = await authenticatedFetch(`${API_URL}/api/admin/outstanding?${qs.toString()}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.detail || json.message || "Failed to load outstanding balances");
    return json;
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadOutstanding({ search, status, fromDate, toDate })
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
  }, [loadOutstanding, search, status, fromDate, toDate]);

  return (
    <section className="erp-page">
      <div className="erp-heading">
        <div>
          <p className="erp-eyebrow">FINANCE & RECEIVABLES</p>
          <h1>Outstanding Payments</h1>
          <span className="erp-subtitle">Live balances derived directly from patient bills and recorded payments.</span>
        </div>
      </div>

      {error && <div className="erp-alert erp-alert-error">{error}</div>}

      <div className="erp-stats">
        <article className="erp-stat-card">
          <Clock3 size={24} />
          <span>Total Outstanding</span>
          <strong>{formatCurrency(data.totalOutstanding)}</strong>
        </article>
        <article className="erp-stat-card">
          <ReceiptText size={24} />
          <span>Open Bills</span>
          <strong>{data.billCount}</strong>
        </article>
        <article className="erp-stat-card">
          <IndianRupee size={24} />
          <span>Total Billed (Open)</span>
          <strong>{formatCurrency(data.totalBilled)}</strong>
        </article>
        <article className="erp-stat-card">
          <Users size={24} />
          <span>Patients with Balance</span>
          <strong>{data.patientSummaries?.length || 0}</strong>
        </article>
      </div>

      <div className="erp-tabs">
        <button className={`erp-tab ${tab === "bills" ? "active" : ""}`} onClick={() => setTab("bills")}>
          Bill-wise Breakdown
        </button>
        <button className={`erp-tab ${tab === "patients" ? "active" : ""}`} onClick={() => setTab("patients")}>
          Patient-wise Summary
        </button>
      </div>

      <div className="erp-card">
        <div className="erp-toolbar">
          <div className="erp-search">
            <Search size={16} />
            <input
              placeholder="Filter by patient name, ID, or bill #..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="erp-filter-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Unpaid & Partially Paid</option>
            <option value="UNPAID">Unpaid Only</option>
            <option value="PARTIALLY_PAID">Partially Paid Only</option>
          </select>
          <input className="erp-filter-input" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <input className="erp-filter-input" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>

        {loading ? (
          <div className="erp-empty">Calculating outstanding balances...</div>
        ) : tab === "bills" ? (
          data.bills.length === 0 ? (
            <div className="erp-empty">No outstanding bills found.</div>
          ) : (
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead>
                  <tr>
                    <th>Bill #</th>
                    <th>Patient</th>
                    <th>Date</th>
                    <th>Total Amount</th>
                    <th>Paid Amount</th>
                    <th>Balance Due</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.bills.map((b) => (
                    <tr key={b.billNumber}>
                      <td><strong>{b.billNumber}</strong></td>
                      <td>{b.patientName} <small style={{ color: "#78899a" }}>({b.patientId})</small></td>
                      <td>{b.billDate}</td>
                      <td>{formatCurrency(b.totalAmount)}</td>
                      <td>{formatCurrency(b.paidAmount)}</td>
                      <td><strong style={{ color: "#b42318" }}>{formatCurrency(b.balance)}</strong></td>
                      <td>
                        <span className={`erp-badge ${b.status === "PARTIALLY_PAID" ? "erp-badge-warning" : "erp-badge-danger"}`}>
                          {b.status.replace("_", " ")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : data.patientSummaries.length === 0 ? (
          <div className="erp-empty">No patient outstanding balances found.</div>
        ) : (
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Patient Name</th>
                  <th>Phone</th>
                  <th>Open Bills</th>
                  <th>Total Billed</th>
                  <th>Total Paid</th>
                  <th>Total Balance</th>
                </tr>
              </thead>
              <tbody>
                {data.patientSummaries.map((p) => (
                  <tr key={p.patientId}>
                    <td><strong>{p.patientId}</strong></td>
                    <td>{p.patientName}</td>
                    <td>{p.patientPhone}</td>
                    <td>{p.billCount}</td>
                    <td>{formatCurrency(p.totalBilled)}</td>
                    <td>{formatCurrency(p.totalPaid)}</td>
                    <td><strong style={{ color: "#b42318" }}>{formatCurrency(p.totalBalance)}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default OutstandingManagement;
