import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeftRight, Plus, Search, Eye, X, IndianRupee, ReceiptText } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "./ErpModule.css";

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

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

function formatCurrency(val) {
  return `₹${Number(val || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function PaymentManagement() {
  const { auth } = useAuth();
  const isAdmin = auth?.role === "ADMIN";
  const [payments, setPayments] = useState([]);
  const [openBills, setOpenBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ billNumber: "", paymentDate: today(), amount: "", paymentMethod: "CASH", referenceNumber: "", notes: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const fetchAll = useCallback(async () => {
    const [pays, bills] = await Promise.all([
      apiRequest("/api/billing/payments"),
      apiRequest("/api/billing/bills"),
    ]);
    return {
      pays,
      openBills: bills.filter((b) => b.status === "UNPAID" || b.status === "PARTIALLY_PAID"),
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchAll()
      .then((res) => {
        if (cancelled) return;
        setPayments(res.pays);
        setOpenBills(res.openBills);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [fetchAll]);

  const reload = async () => {
    setLoading(true);
    try {
      const res = await fetchAll();
      setPayments(res.pays);
      setOpenBills(res.openBills);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const selectedBill = useMemo(
    () => openBills.find((b) => b.billNumber === form.billNumber) || null,
    [openBills, form.billNumber]
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (methodFilter !== "ALL" && p.paymentMethod !== methodFilter) return false;
      if (fromDate && p.paymentDate < fromDate) return false;
      if (toDate && p.paymentDate > toDate) return false;
      if (!term) return true;
      return p.paymentId.toLowerCase().includes(term)
        || p.billNumber.toLowerCase().includes(term)
        || p.patientName.toLowerCase().includes(term)
        || (p.referenceNumber || "").toLowerCase().includes(term);
    });
  }, [payments, search, methodFilter, fromDate, toDate]);

  const totalCollected = useMemo(
    () => filtered.reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [filtered]
  );

  const handleBillSelect = (billNumber) => {
    const bill = openBills.find((b) => b.billNumber === billNumber);
    setForm((prev) => ({
      ...prev,
      billNumber,
      amount: bill ? String(bill.balance) : "",
    }));
  };

  const handleRecord = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.billNumber) errs.billNumber = "Please select a bill";
    if (!form.paymentDate) errs.paymentDate = "Payment date is required";
    if (!form.amount || Number(form.amount) <= 0) errs.amount = "Amount must be greater than 0";
    if (selectedBill && Number(form.amount) > Number(selectedBill.balance)) {
      errs.amount = `Amount cannot exceed balance (${formatCurrency(selectedBill.balance)})`;
    }
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }
    setSaving(true);
    setFieldErrors({});
    try {
      const created = await apiRequest("/api/billing/payments", {
        method: "POST",
        body: JSON.stringify({
          billNumber: form.billNumber,
          paymentDate: form.paymentDate,
          amount: Number(form.amount),
          paymentMethod: form.paymentMethod,
          referenceNumber: form.referenceNumber,
          notes: form.notes,
        }),
      });
      setSuccess(`Payment ${created.paymentId} recorded successfully.`);
      setModalOpen(false);
      await reload();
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
          <p className="erp-eyebrow">FINANCE & PAYMENTS</p>
          <h1>Payment History</h1>
          <span className="erp-subtitle">Record partial or full payments and view payment receipts.</span>
        </div>
        <div className="erp-actions-row">
          {isAdmin && (
            <>
              <Link to="/admin/billing" className="erp-btn-secondary" style={{ textDecoration: "none" }}>
                Bills & Receipts
              </Link>
              <span className="erp-btn-primary" style={{ cursor: "default" }}>
                Payment History
              </span>
            </>
          )}
          <button
            className="erp-btn-primary"
            onClick={() => {
              setForm({ billNumber: "", paymentDate: today(), amount: "", paymentMethod: "CASH", referenceNumber: "", notes: "" });
              setFieldErrors({});
              setModalOpen(true);
            }}
          >
            <Plus size={18} /> Record Payment
          </button>
        </div>
      </div>

      {success && (
        <div className="erp-alert erp-alert-success">
          <span>{success}</span>
          <button className="erp-modal-close" onClick={() => setSuccess("")}><X size={16} /></button>
        </div>
      )}
      {error && (
        <div className="erp-alert erp-alert-error">
          <span>{error}</span>
          <button className="erp-modal-close" onClick={() => setError("")}><X size={16} /></button>
        </div>
      )}

      <div className="erp-stats">
        <article className="erp-stat-card">
          <ArrowLeftRight size={24} />
          <span>Transactions (Filtered)</span>
          <strong>{filtered.length}</strong>
        </article>
        <article className="erp-stat-card">
          <IndianRupee size={24} />
          <span>Collected (Filtered)</span>
          <strong>{formatCurrency(totalCollected)}</strong>
        </article>
        <article className="erp-stat-card">
          <ReceiptText size={24} />
          <span>Open Bills Awaiting Payment</span>
          <strong>{openBills.length}</strong>
        </article>
      </div>

      <div className="erp-card">
        <div className="erp-toolbar">
          <div className="erp-search">
            <Search size={16} />
            <input
              placeholder="Search payment ID, bill #, patient, or reference..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="erp-filter-select" value={methodFilter} onChange={(e) => setMethodFilter(e.target.value)}>
            <option value="ALL">All Methods</option>
            <option value="CASH">Cash</option>
            <option value="UPI">UPI</option>
            <option value="CARD">Card</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
          </select>
          <input className="erp-filter-input" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
          <input className="erp-filter-input" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>

        {loading ? (
          <div className="erp-empty">Loading payments...</div>
        ) : filtered.length === 0 ? (
          <div className="erp-empty">No payment records found.</div>
        ) : (
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Bill #</th>
                  <th>Patient</th>
                  <th>Date</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Amount</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr key={p.paymentId}>
                    <td><strong>{p.paymentId}</strong></td>
                    <td>{p.billNumber}</td>
                    <td>{p.patientName}</td>
                    <td>{p.paymentDate}</td>
                    <td><span className="erp-badge erp-badge-info">{p.paymentMethod.replace("_", " ")}</span></td>
                    <td>{p.referenceNumber || "-"}</td>
                    <td><strong>{formatCurrency(p.amount)}</strong></td>
                    <td>
                      <button className="erp-btn-sm" onClick={() => setReceipt(p)}>
                        <Eye size={14} /> Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="erp-modal-backdrop">
          <div className="erp-modal">
            <header>
              <div>
                <p className="erp-eyebrow">NEW TRANSACTION</p>
                <h2>Record Payment</h2>
              </div>
              <button className="erp-modal-close" onClick={() => setModalOpen(false)}><X size={20} /></button>
            </header>
            <form noValidate onSubmit={handleRecord}>
              <div className="erp-modal-body">
                <div className="erp-form-grid">
                  <div className="erp-field erp-field-full">
                    <label>Select Open Bill *</label>
                    <select value={form.billNumber} aria-invalid={!!fieldErrors.billNumber} onChange={(e) => { handleBillSelect(e.target.value); setFieldErrors((p) => ({ ...p, billNumber: "", amount: "" })); }}>
                      <option value="">Select unpaid or partially paid bill</option>
                      {openBills.map((b) => (
                        <option key={b.billNumber} value={b.billNumber}>
                          {b.billNumber} — {b.patientName} (Balance: {formatCurrency(b.balance)})
                        </option>
                      ))}
                    </select>
                    {fieldErrors.billNumber && <span className="erp-field-error">{fieldErrors.billNumber}</span>}
                  </div>
                  {selectedBill && (
                    <div className="erp-field-full" style={{ padding: 12, background: "#f7fafc", borderRadius: 8, fontSize: 13 }}>
                      Total: <strong>{formatCurrency(selectedBill.totalAmount)}</strong> | Paid: <strong>{formatCurrency(selectedBill.paidAmount)}</strong> | Remaining Balance: <strong style={{ color: "#b42318" }}>{formatCurrency(selectedBill.balance)}</strong>
                    </div>
                  )}
                  <div className="erp-field">
                    <label>Payment Date *</label>
                    <input type="date" value={form.paymentDate} aria-invalid={!!fieldErrors.paymentDate} onChange={(e) => { setForm({ ...form, paymentDate: e.target.value }); setFieldErrors((p) => ({ ...p, paymentDate: "" })); }} />
                    {fieldErrors.paymentDate && <span className="erp-field-error">{fieldErrors.paymentDate}</span>}
                  </div>
                  <div className="erp-field">
                    <label>Amount (₹) *</label>
                    <input type="number" step="0.01" min="0.01" value={form.amount} aria-invalid={!!fieldErrors.amount} onChange={(e) => { setForm({ ...form, amount: e.target.value }); setFieldErrors((p) => ({ ...p, amount: "" })); }} />
                    {fieldErrors.amount && <span className="erp-field-error">{fieldErrors.amount}</span>}
                  </div>
                  <div className="erp-field">
                    <label>Payment Method *</label>
                    <select value={form.paymentMethod} aria-invalid={!!fieldErrors.paymentMethod} onChange={(e) => { setForm({ ...form, paymentMethod: e.target.value }); setFieldErrors((p) => ({ ...p, paymentMethod: "" })); }}>
                      <option value="CASH">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="CARD">Card</option>
                      <option value="BANK_TRANSFER">Bank Transfer</option>
                    </select>
                    {fieldErrors.paymentMethod && <span className="erp-field-error">{fieldErrors.paymentMethod}</span>}
                  </div>
                  <div className="erp-field">
                    <label>Reference Number</label>
                    <input value={form.referenceNumber} aria-invalid={!!fieldErrors.referenceNumber} onChange={(e) => { setForm({ ...form, referenceNumber: e.target.value }); setFieldErrors((p) => ({ ...p, referenceNumber: "" })); }} placeholder="Transaction / UPI ref" />
                    {fieldErrors.referenceNumber && <span className="erp-field-error">{fieldErrors.referenceNumber}</span>}
                  </div>
                  <div className="erp-field erp-field-full">
                    <label>Notes</label>
                    <input value={form.notes} aria-invalid={!!fieldErrors.notes} onChange={(e) => { setForm({ ...form, notes: e.target.value }); setFieldErrors((p) => ({ ...p, notes: "" })); }} placeholder="Optional notes" />
                    {fieldErrors.notes && <span className="erp-field-error">{fieldErrors.notes}</span>}
                  </div>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn-secondary" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="erp-btn-primary" disabled={saving}>{saving ? "Saving..." : "Save Payment"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {receipt && (
        <div className="erp-modal-backdrop">
          <div className="erp-modal">
            <header>
              <div>
                <p className="erp-eyebrow">PAYMENT RECEIPT</p>
                <h2>{receipt.paymentId}</h2>
              </div>
              <button className="erp-modal-close" onClick={() => setReceipt(null)}><X size={20} /></button>
            </header>
            <div className="erp-modal-body">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, fontSize: 14 }}>
                <div><strong>Patient:</strong> {receipt.patientName} ({receipt.patientId})</div>
                <div><strong>Bill Number:</strong> {receipt.billNumber}</div>
                <div><strong>Payment Date:</strong> {receipt.paymentDate}</div>
                <div><strong>Payment Method:</strong> {receipt.paymentMethod.replace("_", " ")}</div>
                <div><strong>Reference #:</strong> {receipt.referenceNumber || "-"}</div>
                <div><strong>Recorded By:</strong> {receipt.recordedBy}</div>
                <div><strong>Amount Paid:</strong> <strong style={{ color: "#027a48" }}>{formatCurrency(receipt.amount)}</strong></div>
                <div><strong>Remaining Bill Balance:</strong> <strong>{formatCurrency(receipt.billBalance)}</strong></div>
                {receipt.notes && <div style={{ gridColumn: "1 / -1" }}><strong>Notes:</strong> {receipt.notes}</div>}
              </div>
            </div>
            <div className="erp-modal-footer">
              <button className="erp-btn-primary" onClick={() => window.print()}>Print Receipt</button>
              <button className="erp-btn-secondary" onClick={() => setReceipt(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default PaymentManagement;
