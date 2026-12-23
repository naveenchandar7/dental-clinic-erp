import { useCallback, useEffect, useState } from "react";
import {
  Users, Stethoscope, CalendarDays, BriefcaseMedical, IndianRupee, Clock3, CheckCircle2, BarChart3
} from "lucide-react";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "../shared/ErpModule.css";

function formatCurrency(val) {
  return `₹${Number(val || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function ReportsAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const loadReports = useCallback(async (from, to) => {
    const qs = new URLSearchParams();
    if (from) qs.set("fromDate", from);
    if (to) qs.set("toDate", to);
    const res = await authenticatedFetch(`${API_URL}/api/admin/reports?${qs.toString()}`);
    const json = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(json.detail || json.message || "Failed to load reports");
    return json;
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadReports(fromDate, toDate)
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
  }, [loadReports, fromDate, toDate]);

  const billing = data?.billingSummary || {};
  const appts = data?.appointmentStats || {};
  const treats = data?.treatmentStats || {};
  const methods = data?.paymentByMethod || {};
  const monthly = data?.monthlySummary || [];

  return (
    <section className="erp-page">
      <div className="erp-heading">
        <div>
          <p className="erp-eyebrow">ANALYTICS & INSIGHTS</p>
          <h1>Reports & Analytics</h1>
          <span className="erp-subtitle">Real-time clinic performance, appointments, treatments, and revenue metrics.</span>
        </div>
        <div className="erp-actions-row">
          <input className="erp-filter-input" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} title="From date" />
          <input className="erp-filter-input" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} title="To date" />
          {(fromDate || toDate) && (
            <button className="erp-btn-secondary" onClick={() => { setFromDate(""); setToDate(""); }}>Reset</button>
          )}
        </div>
      </div>

      {error && <div className="erp-alert erp-alert-error">{error}</div>}

      {loading ? (
        <div className="erp-empty">Loading analytics...</div>
      ) : data && (
        <>
          <div className="erp-stats">
            <article className="erp-stat-card">
              <Users size={24} />
              <span>Patients (Active / Total)</span>
              <strong>{data.activePatients} / {data.totalPatients}</strong>
            </article>
            <article className="erp-stat-card">
              <Stethoscope size={24} />
              <span>Doctors (Active / Total)</span>
              <strong>{data.activeDoctors} / {data.totalDoctors}</strong>
            </article>
            <article className="erp-stat-card">
              <CalendarDays size={24} />
              <span>Total Appointments</span>
              <strong>{appts.total || 0}</strong>
            </article>
            <article className="erp-stat-card">
              <BriefcaseMedical size={24} />
              <span>Total Treatments</span>
              <strong>{treats.total || 0}</strong>
            </article>
            <article className="erp-stat-card">
              <IndianRupee size={24} />
              <span>Total Billed</span>
              <strong>{formatCurrency(billing.totalBilled)}</strong>
            </article>
            <article className="erp-stat-card">
              <CheckCircle2 size={24} />
              <span>Total Collected</span>
              <strong>{formatCurrency(billing.totalCollected)}</strong>
            </article>
            <article className="erp-stat-card">
              <Clock3 size={24} />
              <span>Outstanding Balance</span>
              <strong>{formatCurrency(billing.totalOutstanding)}</strong>
            </article>
          </div>

          <div className="erp-form-grid" style={{ marginBottom: 20 }}>
            <div className="erp-card" style={{ marginBottom: 0 }}>
              <div className="erp-card-header"><h3>Appointment Breakdown</h3></div>
              <div className="erp-table-wrap">
                <table className="erp-table">
                  <tbody>
                    <tr><td>Scheduled</td><td><strong>{appts.scheduled || 0}</strong></td></tr>
                    <tr><td>No Show</td><td><strong>{appts.noShow || 0}</strong></td></tr>
                    <tr><td>Completed</td><td><strong>{appts.completed || 0}</strong></td></tr>
                    <tr><td>Cancelled</td><td><strong>{appts.cancelled || 0}</strong></td></tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="erp-card" style={{ marginBottom: 0 }}>
              <div className="erp-card-header"><h3>Treatment Breakdown</h3></div>
              <div className="erp-table-wrap">
                <table className="erp-table">
                  <tbody>
                    <tr><td>Planned</td><td><strong>{treats.planned || 0}</strong></td></tr>
                    <tr><td>Completed</td><td><strong>{treats.completed || 0}</strong></td></tr>
                    <tr><td>Cancelled</td><td><strong>{treats.cancelled || 0}</strong></td></tr>
                    <tr><td>Total Procedure Value</td><td><strong>{formatCurrency(treats.totalValue)}</strong></td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="erp-card">
            <div className="erp-card-header">
              <h3>Collections by Payment Method</h3>
              <BarChart3 size={18} color="#087b9d" />
            </div>
            <div className="erp-table-wrap">
              <table className="erp-table">
                <thead>
                  <tr><th>Cash</th><th>UPI</th><th>Card</th><th>Bank Transfer</th></tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>{formatCurrency(methods.CASH)}</strong></td>
                    <td><strong>{formatCurrency(methods.UPI)}</strong></td>
                    <td><strong>{formatCurrency(methods.CARD)}</strong></td>
                    <td><strong>{formatCurrency(methods.BANK_TRANSFER)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="erp-card">
            <div className="erp-card-header"><h3>Month-wise Financial & Appointment Summary</h3></div>
            {monthly.length === 0 ? (
              <div className="erp-empty">No monthly data available for the selected range.</div>
            ) : (
              <div className="erp-table-wrap">
                <table className="erp-table">
                  <thead>
                    <tr><th>Month</th><th>Appointments</th><th>Billed Amount</th><th>Collected Amount</th></tr>
                  </thead>
                  <tbody>
                    {monthly.map((row) => (
                      <tr key={row.month}>
                        <td><strong>{row.month}</strong></td>
                        <td>{row.appointments}</td>
                        <td>{formatCurrency(row.billed)}</td>
                        <td><strong>{formatCurrency(row.collected)}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export default ReportsAnalytics;
