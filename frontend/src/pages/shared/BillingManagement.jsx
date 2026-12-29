import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ReceiptText, Plus, Search, Eye, Pencil, Ban, X, IndianRupee, CheckCircle2, Clock3, CreditCard, Printer
} from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { API_URL, authenticatedFetch } from "../../services/authService.js";
import "./ErpModule.css";

const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

const emptyItem = () => ({ treatmentId: "", description: "", quantity: 1, unitPrice: "" });

function matchCatalogPrice(procedureName, catalog) {
  const text = (procedureName || "").trim().toLowerCase();
  if (!text || !Array.isArray(catalog) || catalog.length === 0) return "";
  const exact = catalog.find((s) => s.serviceName.toLowerCase() === text);
  if (exact) return String(exact.defaultPrice);
  const partial = catalog.find((s) => {
    const name = s.serviceName.toLowerCase();
    return name.includes(text) || text.includes(name.split("(")[0].trim());
  });
  return partial ? String(partial.defaultPrice) : "";
}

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

function statusBadgeClass(status) {
  switch (status) {
    case "PAID": return "erp-badge erp-badge-success";
    case "PARTIALLY_PAID": return "erp-badge erp-badge-warning";
    case "CANCELLED": return "erp-badge erp-badge-neutral";
    default: return "erp-badge erp-badge-danger";
  }
}

function formatCurrency(val) {
  const num = Number(val || 0);
  return `₹${num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function BillingManagement() {
  const { auth } = useAuth();
  const [, setSearchParams] = useSearchParams();
  const patientEndpoint = auth?.role === "ADMIN" ? "/api/admin/patients" : "/api/reception/patients";

  const [bills, setBills] = useState([]);
  const [patients, setPatients] = useState([]);
  const [treatments, setTreatments] = useState([]);
  const [catalogServices, setCatalogServices] = useState([]);
  const [serviceSearch, setServiceSearch] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [clinicTaxRate, setClinicTaxRate] = useState(18);
  const [applyAutoTax, setApplyAutoTax] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editingBillNumber, setEditingBillNumber] = useState(null);
  const [form, setForm] = useState({ patientId: "", billDate: today(), discount: "0", tax: "0", paymentMethod: "CASH", referenceNumber: "", notes: "", items: [emptyItem()] });
  const [fieldErrors, setFieldErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const [viewBill, setViewBill] = useState(null);
  const [billPayments, setBillPayments] = useState([]);
  const [payOpen, setPayOpen] = useState(false);
  const [payForm, setPayForm] = useState({ billNumber: "", paymentDate: today(), amount: "", paymentMethod: "CASH", referenceNumber: "", notes: "" });
  const [payErrors, setPayErrors] = useState({});

  const fetchAll = useCallback(async () => {
    const [billsData, patientsData, treatmentsData, settingsData, servicesData] = await Promise.all([
      apiRequest("/api/billing/bills"),
      apiRequest(patientEndpoint),
      apiRequest("/api/billing/treatments"),
      apiRequest("/api/billing/settings").catch(() => ({ defaultTaxRate: 18 })),
      apiRequest("/api/billing/services").catch(() => []),
    ]);
    return { billsData, patientsData, treatmentsData, settingsData, servicesData };
  }, [patientEndpoint]);

  useEffect(() => {
    let cancelled = false;
    fetchAll()
      .then(({ billsData, patientsData, treatmentsData, settingsData, servicesData }) => {
        if (cancelled) return;
        const taxRate = Number(settingsData?.defaultTaxRate ?? 18);
        const activeServices = Array.isArray(servicesData) ? servicesData : [];
        setClinicTaxRate(taxRate);
        setCatalogServices(activeServices);
        setBills(billsData);
        const activePatients = patientsData.filter((p) => p.status === "Active");
        setPatients(activePatients);
        setTreatments(treatmentsData);
        setLoading(false);

        const prefillPatientId = new URLSearchParams(window.location.search).get("patientId");
        if (prefillPatientId && activePatients.some((p) => p.patientId === prefillPatientId)) {
          const billedTreatmentIds = new Set(
            billsData
              .filter((b) => b.status !== "CANCELLED")
              .flatMap((b) => (b.items || []).map((it) => it.treatmentId).filter(Boolean))
          );
          const unbilledItems = treatmentsData
            .filter((t) => t.patientId === prefillPatientId && !billedTreatmentIds.has(t.treatmentId))
            .map((t) => {
              const rate = Number(t.amount) > 0 ? String(t.amount) : matchCatalogPrice(t.procedureName, activeServices);
              return {
                treatmentId: t.treatmentId,
                description: `${t.procedureName}${t.toothNumber ? ` (Tooth ${t.toothNumber})` : ""}`,
                quantity: 1,
                unitPrice: rate,
              };
            });
          const consultSvc = activeServices.find((s) => s.category === "Consultation" || s.serviceName.toLowerCase().includes("consult"));
          const prefilledItems = [
            ...(consultSvc ? [{ treatmentId: "", description: consultSvc.serviceName, quantity: 1, unitPrice: String(consultSvc.defaultPrice) }] : []),
            ...unbilledItems,
          ];
          setEditingBillNumber(null);
          setApplyAutoTax(taxRate > 0);
          setForm({
            patientId: prefillPatientId,
            billDate: today(),
            discount: "0",
            tax: "0",
            paymentMethod: "CASH",
            referenceNumber: "",
            notes: "",
            items: prefilledItems.length > 0 ? prefilledItems : [emptyItem()],
          });
          setFieldErrors({});
          setFormOpen(true);
          setSearchParams({}, { replace: true });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err.message);
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [fetchAll, setSearchParams]);

  const reload = async () => {
    setLoading(true);
    try {
      const { billsData, patientsData, treatmentsData, settingsData, servicesData } = await fetchAll();
      setClinicTaxRate(Number(settingsData?.defaultTaxRate ?? 18));
      setCatalogServices(Array.isArray(servicesData) ? servicesData : []);
      setBills(billsData);
      setPatients(patientsData.filter((p) => p.status === "Active"));
      setTreatments(treatmentsData);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const filteredCatalogServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    if (!q) return catalogServices;
    return catalogServices.filter((s) =>
      s.serviceName.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
    );
  }, [catalogServices, serviceSearch]);

  const filteredBills = useMemo(() => {
    const term = search.trim().toLowerCase();
    return bills.filter((b) => {
      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;
      if (fromDate && b.billDate < fromDate) return false;
      if (toDate && b.billDate > toDate) return false;
      if (!term) return true;
      return b.billNumber.toLowerCase().includes(term)
        || b.patientName.toLowerCase().includes(term)
        || b.patientId.toLowerCase().includes(term);
    });
  }, [bills, search, statusFilter, fromDate, toDate]);

  const stats = useMemo(() => {
    const active = bills.filter((b) => b.status !== "CANCELLED");
    const totalBilled = active.reduce((acc, b) => acc + Number(b.totalAmount || 0), 0);
    const totalPaid = active.reduce((acc, b) => acc + Number(b.paidAmount || 0), 0);
    const totalBalance = active.reduce((acc, b) => acc + Number(b.balance || 0), 0);
    return { count: bills.length, totalBilled, totalPaid, totalBalance };
  }, [bills]);

  const computedFormTotals = useMemo(() => {
    const subtotal = form.items.reduce((sum, item) => {
      const qty = Math.max(0, Number(item.quantity || 0));
      const price = Math.max(0, Number(item.unitPrice || 0));
      return sum + qty * price;
    }, 0);
    const discount = Math.max(0, Number(form.discount || 0));
    const taxable = Math.max(0, subtotal - discount);
    const tax = applyAutoTax
      ? Number(((taxable * clinicTaxRate) / 100).toFixed(2))
      : Math.max(0, Number(form.tax || 0));
    const total = Math.max(0, taxable + tax);
    return { subtotal, discount, tax, total };
  }, [form.items, form.discount, form.tax, applyAutoTax, clinicTaxRate]);

  const openCreate = () => {
    setEditingBillNumber(null);
    setApplyAutoTax(clinicTaxRate > 0);
    setServiceSearch("");
    setSelectedServiceId("");
    const consultSvc = catalogServices.find((s) => s.category === "Consultation" || s.serviceName.toLowerCase().includes("consult"));
    setForm({
      patientId: "",
      billDate: today(),
      discount: "0",
      tax: "0",
      paymentMethod: "CASH",
      referenceNumber: "",
      notes: "",
      items: [consultSvc ? { treatmentId: "", description: consultSvc.serviceName, quantity: 1, unitPrice: String(consultSvc.defaultPrice) } : emptyItem()],
    });
    setFieldErrors({});
    setFormOpen(true);
  };

  const addCatalogService = (svc) => {
    setForm((prev) => {
      const hasOnlyBlank = prev.items.length === 1 && !prev.items[0].description.trim() && !prev.items[0].unitPrice;
      const newItem = { treatmentId: "", description: svc.serviceName, quantity: 1, unitPrice: String(svc.defaultPrice) };
      return { ...prev, items: hasOnlyBlank ? [newItem] : [...prev.items, newItem] };
    });
  };

  const openEdit = (bill) => {
    setEditingBillNumber(bill.billNumber);
    setApplyAutoTax(false);
    setForm({
      patientId: bill.patientId,
      billDate: bill.billDate,
      discount: String(bill.discount ?? 0),
      tax: String(bill.tax ?? 0),
      notes: bill.notes || "",
      items: bill.items.map((it) => ({
        treatmentId: it.treatmentId || "",
        description: it.description,
        quantity: it.quantity,
        unitPrice: String(it.unitPrice),
      })),
    });
    setFieldErrors({});
    setFormOpen(true);
  };

  const openDetails = async (bill) => {
    setViewBill(bill);
    try {
      const pays = await apiRequest(`/api/billing/payments/by-bill/${bill.billNumber}`);
      setBillPayments(pays);
    } catch {
      setBillPayments([]);
    }
  };

  const openRecordPayment = (bill) => {
    setPayForm({
      billNumber: bill.billNumber,
      paymentDate: today(),
      amount: String(bill.balance),
      paymentMethod: "CASH",
      referenceNumber: "",
      notes: "",
    });
    setPayErrors({});
    setPayOpen(true);
  };

  const handleItemChange = (idx, field, value) => {
    setForm((prev) => {
      const items = prev.items.map((item, i) => {
        if (i !== idx) return item;
        const next = { ...item, [field]: value };
        if (field === "treatmentId" && value) {
          const tr = treatments.find((t) => t.treatmentId === value);
          if (tr) {
            next.description = `${tr.procedureName}${tr.toothNumber ? ` (Tooth ${tr.toothNumber})` : ""}`;
            next.unitPrice = String(tr.amount);
            next.quantity = 1;
          }
        }
        return next;
      });
      return { ...prev, items };
    });
  };

  const validateBillForm = () => {
    const errs = {};
    if (!form.patientId) errs.patientId = "Please select a patient";
    if (!form.billDate) errs.billDate = "Bill date is required";
    if (Number(form.discount) < 0) errs.discount = "Discount cannot be negative";
    if (Number(form.tax) < 0) errs.tax = "Tax cannot be negative";
    if (Number(form.discount) > computedFormTotals.subtotal) errs.discount = "Discount cannot exceed subtotal";
    if (!form.items.length) errs.items = "Add at least one bill item";
    form.items.forEach((it, idx) => {
      if (!it.description.trim()) errs[`items[${idx}].description`] = "Description is required";
      if (!it.quantity || Number(it.quantity) < 1) errs[`items[${idx}].quantity`] = "Min qty 1";
      if (!it.unitPrice || Number(it.unitPrice) <= 0) errs[`items[${idx}].unitPrice`] = "Must be > 0";
    });
    return errs;
  };

  const handleSaveBill = async (e) => {
    e.preventDefault();
    const errs = validateBillForm();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }
    setSaving(true);
    setFieldErrors({});
    try {
      const payload = {
        patientId: form.patientId,
        billDate: form.billDate,
        discount: Number(form.discount || 0),
        tax: computedFormTotals.tax,
        notes: form.notes,
        items: form.items.map((it) => ({
          treatmentId: it.treatmentId || null,
          description: it.description.trim(),
          quantity: Number(it.quantity),
          unitPrice: Number(it.unitPrice),
        })),
      };
      if (editingBillNumber) {
        await apiRequest(`/api/billing/bills/${editingBillNumber}`, { method: "PUT", body: JSON.stringify(payload) });
        setSuccess(`Bill ${editingBillNumber} updated successfully.`);
        setFormOpen(false);
        await reload();
      } else {
        const created = await apiRequest("/api/billing/bills", { method: "POST", body: JSON.stringify(payload) });
        await apiRequest("/api/billing/payments", {
          method: "POST",
          body: JSON.stringify({
            billNumber: created.billNumber,
            paymentDate: form.billDate,
            amount: Number(created.totalAmount),
            paymentMethod: form.paymentMethod || "CASH",
            referenceNumber: form.referenceNumber || "",
            notes: "Paid at billing",
          }),
        });
        setSuccess(`Bill ${created.billNumber} paid & receipt generated!`);
        setFormOpen(false);
        const { billsData, patientsData, treatmentsData } = await fetchAll();
        setBills(billsData);
        setPatients(patientsData.filter((p) => p.status === "Active"));
        setTreatments(treatmentsData);
        const paidBill = billsData.find((b) => b.billNumber === created.billNumber) || created;
        await openDetails(paidBill);
      }
    } catch (err) {
      setFieldErrors(err.fieldErrors || {});
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleCancelBill = async (billNumber) => {
    if (!window.confirm(`Are you sure you want to cancel bill ${billNumber}?`)) return;
    try {
      await apiRequest(`/api/billing/bills/${billNumber}/cancel`, { method: "PATCH" });
      setSuccess(`Bill ${billNumber} cancelled.`);
      await reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!payForm.paymentDate) errs.paymentDate = "Payment date is required";
    if (!payForm.amount || Number(payForm.amount) <= 0) errs.amount = "Amount must be greater than 0";
    if (Object.keys(errs).length) {
      setPayErrors(errs);
      return;
    }
    setSaving(true);
    try {
      const created = await apiRequest("/api/billing/payments", {
        method: "POST",
        body: JSON.stringify({
          billNumber: payForm.billNumber,
          paymentDate: payForm.paymentDate,
          amount: Number(payForm.amount),
          paymentMethod: payForm.paymentMethod,
          referenceNumber: payForm.referenceNumber,
          notes: payForm.notes,
        }),
      });
      setSuccess(`Payment ${created.paymentId} recorded for ${payForm.billNumber}.`);
      setPayOpen(false);
      setViewBill(null);
      await reload();
    } catch (err) {
      setPayErrors(err.fieldErrors || {});
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="erp-page">
      <div className="erp-heading">
        <div>
          <p className="erp-eyebrow">FINANCE & BILLING</p>
          <h1>Billing & Invoices</h1>
          <span className="erp-subtitle">Create patient invoices, link treatments, and track payment status.</span>
        </div>
        <div className="erp-actions-row">
          {auth?.role === "ADMIN" && (
            <>
              <span className="erp-btn-primary" style={{ cursor: "default" }}>
                Bills & Receipts
              </span>
              <Link to="/admin/payments" className="erp-btn-secondary" style={{ textDecoration: "none" }}>
                Payment History
              </Link>
            </>
          )}
          <button className="erp-btn-primary" onClick={openCreate}>
            <Plus size={18} /> Create Bill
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
          <ReceiptText size={24} />
          <span>Total Bills</span>
          <strong>{stats.count}</strong>
        </article>
        <article className="erp-stat-card">
          <IndianRupee size={24} />
          <span>Total Billed</span>
          <strong>{formatCurrency(stats.totalBilled)}</strong>
        </article>
        <article className="erp-stat-card">
          <CheckCircle2 size={24} />
          <span>Collected</span>
          <strong>{formatCurrency(stats.totalPaid)}</strong>
        </article>
        <article className="erp-stat-card">
          <Clock3 size={24} />
          <span>Outstanding</span>
          <strong>{formatCurrency(stats.totalBalance)}</strong>
        </article>
      </div>

      <div className="erp-card">
        <div className="erp-toolbar">
          <div className="erp-search">
            <Search size={16} />
            <input
              placeholder="Search by bill number or patient..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="erp-filter-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="ALL">All Statuses</option>
            <option value="UNPAID">Unpaid</option>
            <option value="PARTIALLY_PAID">Partially Paid</option>
            <option value="PAID">Paid</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <input className="erp-filter-input" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} title="From date" />
          <input className="erp-filter-input" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} title="To date" />
        </div>

        {loading ? (
          <div className="erp-empty">Loading bills...</div>
        ) : filteredBills.length === 0 ? (
          <div className="erp-empty">No bills found matching your filters.</div>
        ) : (
          <div className="erp-table-wrap">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Bill #</th>
                  <th>Patient</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredBills.map((bill) => (
                  <tr key={bill.billNumber}>
                    <td><strong>{bill.billNumber}</strong></td>
                    <td>
                      <div>{bill.patientName}</div>
                      <small style={{ color: "#78899a" }}>{bill.patientId}</small>
                    </td>
                    <td>{bill.billDate}</td>
                    <td>{formatCurrency(bill.totalAmount)}</td>
                    <td>{formatCurrency(bill.paidAmount)}</td>
                    <td><strong>{formatCurrency(bill.balance)}</strong></td>
                    <td><span className={statusBadgeClass(bill.status)}>{bill.status.replace("_", " ")}</span></td>
                    <td>
                      <div className="erp-actions-row">
                        <button className="erp-btn-sm" onClick={() => openDetails(bill)} title="View details">
                          <Eye size={14} /> View
                        </button>
                        {bill.status === "UNPAID" && Number(bill.paidAmount) === 0 && (
                          <button className="erp-btn-sm" onClick={() => openEdit(bill)} title="Edit bill">
                            <Pencil size={14} /> Edit
                          </button>
                        )}
                        {(bill.status === "UNPAID" || bill.status === "PARTIALLY_PAID") && (
                          <button className="erp-btn-sm" onClick={() => openRecordPayment(bill)} title="Record payment">
                            <CreditCard size={14} /> Pay
                          </button>
                        )}
                        {bill.status === "UNPAID" && Number(bill.paidAmount) === 0 && (
                          <button className="erp-btn-danger" onClick={() => handleCancelBill(bill.billNumber)} title="Cancel bill">
                            <Ban size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {formOpen && (
        <div className="erp-modal-backdrop">
          <div className="erp-modal erp-modal-lg">
            <header>
              <div>
                <p className="erp-eyebrow">{editingBillNumber ? `EDIT ${editingBillNumber}` : "NEW INVOICE"}</p>
                <h2>{editingBillNumber ? "Update Bill" : "Create Patient Bill"}</h2>
              </div>
              <button className="erp-modal-close" onClick={() => setFormOpen(false)}><X size={20} /></button>
            </header>
            <form noValidate onSubmit={handleSaveBill}>
              <div className="erp-modal-body">
                <div className="erp-form-grid">
                  <div className="erp-field">
                    <label>Patient *</label>
                    <select
                      value={form.patientId}
                      disabled={Boolean(editingBillNumber)}
                      onChange={(e) => setForm({ ...form, patientId: e.target.value })}
                    >
                      <option value="">Select active patient</option>
                      {patients.map((p) => (
                        <option key={p.patientId} value={p.patientId}>{p.fullName} ({p.patientId})</option>
                      ))}
                    </select>
                    {fieldErrors.patientId && <span className="erp-field-error">{fieldErrors.patientId}</span>}
                  </div>
                  <div className="erp-field">
                    <label>Bill Date *</label>
                    <input type="date" value={form.billDate} onChange={(e) => setForm({ ...form, billDate: e.target.value })} />
                    {fieldErrors.billDate && <span className="erp-field-error">{fieldErrors.billDate}</span>}
                  </div>
                </div>

                <div style={{ marginTop: 18 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 10, flexWrap: "wrap" }}>
                    <strong style={{ fontSize: 14, color: "#183b5b" }}>Bill Items</strong>
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", flex: 1, justifyContent: "flex-end" }}>
                      <input
                        placeholder="Search catalog..."
                        value={serviceSearch}
                        onChange={(e) => setServiceSearch(e.target.value)}
                        style={{ height: 34, width: 150, padding: "0 10px", borderRadius: 6, border: "1px solid #d5e0e8", fontSize: 12 }}
                      />
                      <select
                        value={selectedServiceId}
                        onChange={(e) => setSelectedServiceId(e.target.value)}
                        style={{ height: 34, minWidth: 210, maxWidth: 280, padding: "0 10px", borderRadius: 6, border: "1px solid #d5e0e8", fontSize: 12, background: "#fff" }}
                      >
                        <option value="">-- Select Procedure from Catalog --</option>
                        {filteredCatalogServices.map((svc) => (
                          <option key={svc.id} value={String(svc.id)}>
                            {svc.serviceName} ({svc.category}) — ₹{Number(svc.defaultPrice).toLocaleString("en-IN")}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="erp-btn-primary"
                        style={{ minHeight: 34, padding: "0 12px", fontSize: 12 }}
                        disabled={!selectedServiceId}
                        onClick={() => {
                          const svc = catalogServices.find((s) => String(s.id) === selectedServiceId);
                          if (svc) {
                            addCatalogService(svc);
                            setSelectedServiceId("");
                          }
                        }}
                      >
                        <Plus size={14} /> Add Service
                      </button>
                      <button
                        type="button"
                        className="erp-btn-sm"
                        style={{ minHeight: 34 }}
                        onClick={() => setForm((prev) => ({ ...prev, items: [...prev.items, emptyItem()] }))}
                      >
                        <Plus size={14} /> Custom Item
                      </button>
                    </div>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "2.2fr 0.6fr 0.9fr 0.8fr auto", gap: 8, padding: "8px 10px", background: "#f4f7fa", borderRadius: "8px 8px 0 0", border: "1px solid #e2eaf0", fontSize: 11, fontWeight: 700, color: "#52677b", textTransform: "uppercase" }}>
                    <span>Service / Procedure *</span>
                    <span>Qty</span>
                    <span>Unit Fee (₹) *</span>
                    <span>Total</span>
                    <span></span>
                  </div>
                  <div style={{ border: "1px solid #e2eaf0", borderTop: 0, borderRadius: "0 0 8px 8px", padding: "10px" }}>
                    {form.items.map((item, idx) => {
                      const lineTotal = Math.max(0, Number(item.quantity || 0)) * Math.max(0, Number(item.unitPrice || 0));
                      return (
                        <div key={idx} style={{ display: "grid", gridTemplateColumns: "2.2fr 0.6fr 0.9fr 0.8fr auto", gap: 8, marginBottom: idx === form.items.length - 1 ? 0 : 10, alignItems: "center" }}>
                          <div className="erp-field" style={{ margin: 0 }}>
                            <input
                              placeholder="e.g. Consultation Fee, Root Canal..."
                              value={item.description}
                              onChange={(e) => handleItemChange(idx, "description", e.target.value)}
                            />
                            {fieldErrors[`items[${idx}].description`] && <span className="erp-field-error">{fieldErrors[`items[${idx}].description`]}</span>}
                          </div>
                          <div className="erp-field" style={{ margin: 0 }}>
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => handleItemChange(idx, "quantity", e.target.value)}
                            />
                            {fieldErrors[`items[${idx}].quantity`] && <span className="erp-field-error">{fieldErrors[`items[${idx}].quantity`]}</span>}
                          </div>
                          <div className="erp-field" style={{ margin: 0 }}>
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              placeholder="Fee ₹"
                              value={item.unitPrice}
                              onChange={(e) => handleItemChange(idx, "unitPrice", e.target.value)}
                            />
                            {fieldErrors[`items[${idx}].unitPrice`] && <span className="erp-field-error">{fieldErrors[`items[${idx}].unitPrice`]}</span>}
                          </div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: "#183b5b" }}>
                            {formatCurrency(lineTotal)}
                          </div>
                          <button
                            type="button"
                            className="erp-btn-danger"
                            disabled={form.items.length === 1}
                            title="Remove item"
                            onClick={() => setForm((prev) => ({ ...prev, items: prev.items.filter((_, i) => i !== idx) }))}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="erp-form-grid" style={{ marginTop: 14 }}>
                  <div className="erp-field">
                    <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span>Tax ({clinicTaxRate}% from Settings)</span>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600 }}>
                        <input
                          type="checkbox"
                          checked={applyAutoTax}
                          onChange={(e) => setApplyAutoTax(e.target.checked)}
                          style={{ width: 15, height: 15, margin: 0 }}
                        />
                        Auto {clinicTaxRate}%
                      </span>
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      disabled={applyAutoTax}
                      value={applyAutoTax ? computedFormTotals.tax : form.tax}
                      onChange={(e) => setForm({ ...form, tax: e.target.value })}
                    />
                    {fieldErrors.tax && <span className="erp-field-error">{fieldErrors.tax}</span>}
                  </div>
                  {!editingBillNumber && (
                    <div className="erp-field">
                      <label>Payment Method *</label>
                      <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                        <option value="CASH">Cash</option>
                        <option value="UPI">UPI</option>
                        <option value="CARD">Card</option>
                        <option value="BANK_TRANSFER">Bank Transfer</option>
                      </select>
                    </div>
                  )}
                  {!editingBillNumber && form.paymentMethod !== "CASH" && (
                    <div className="erp-field">
                      <label>UPI / Card Reference No.</label>
                      <input value={form.referenceNumber} onChange={(e) => setForm({ ...form, referenceNumber: e.target.value })} placeholder="Transaction ID (optional)" />
                    </div>
                  )}
                  <div className="erp-field erp-field-full">
                    <label>Notes</label>
                    <textarea rows="2" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Optional billing notes..." />
                  </div>
                </div>

                <div style={{ marginTop: 16, padding: 14, background: "#f7fafc", borderRadius: 10, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
                  <span>Subtotal: <strong>{formatCurrency(computedFormTotals.subtotal)}</strong></span>
                  <span>Tax: <strong>+{formatCurrency(computedFormTotals.tax)}</strong></span>
                  <span style={{ fontSize: 16, color: "#087f9e" }}>Total to Pay: <strong>{formatCurrency(computedFormTotals.total)}</strong></span>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn-secondary" onClick={() => setFormOpen(false)}>Cancel</button>
                <button type="submit" className="erp-btn-primary" disabled={saving}>
                  {saving ? "Processing..." : editingBillNumber ? "Update Bill" : `Collect ${formatCurrency(computedFormTotals.total)} & Print Receipt`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewBill && (
        <div className="erp-modal-backdrop erp-print-container">
          <div className="erp-modal erp-printable-receipt">
            <header>
              <div>
                <p className="erp-eyebrow">INVOICE & RECEIPT</p>
                <h2>{viewBill.billNumber}</h2>
              </div>
              <button className="erp-modal-close erp-no-print" onClick={() => setViewBill(null)}><X size={20} /></button>
            </header>
            <div className="erp-modal-body">
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 18 }}>
                <div><strong>Patient:</strong> {viewBill.patientName} ({viewBill.patientId})</div>
                <div><strong>Phone:</strong> {viewBill.patientPhone}</div>
                <div><strong>Bill Date:</strong> {viewBill.billDate}</div>
                <div><strong>Status:</strong> <span className={statusBadgeClass(viewBill.status)}>{viewBill.status.replace("_", " ")}</span></div>
              </div>
              <table className="erp-table" style={{ marginBottom: 16 }}>
                <thead>
                  <tr><th>Description</th><th>Qty</th><th>Unit Price</th><th>Amount</th></tr>
                </thead>
                <tbody>
                  {viewBill.items.map((it) => (
                    <tr key={it.id}>
                      <td>{it.description}{it.treatmentId ? ` (${it.treatmentId})` : ""}</td>
                      <td>{it.quantity}</td>
                      <td>{formatCurrency(it.unitPrice)}</td>
                      <td>{formatCurrency(it.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div style={{ display: "flex", justifyContent: "flex-end", gap: 20, flexWrap: "wrap", padding: "12px 0", borderTop: "1px solid #eef3f6" }}>
                <span>Subtotal: <strong>{formatCurrency(viewBill.subtotal)}</strong></span>
                <span>Discount: <strong>{formatCurrency(viewBill.discount)}</strong></span>
                <span>Tax: <strong>{formatCurrency(viewBill.tax)}</strong></span>
                <span>Total: <strong>{formatCurrency(viewBill.totalAmount)}</strong></span>
                <span>Paid: <strong>{formatCurrency(viewBill.paidAmount)}</strong></span>
                <span style={{ color: "#b42318" }}>Balance: <strong>{formatCurrency(viewBill.balance)}</strong></span>
              </div>
              {billPayments.length > 0 && (
                <div style={{ marginTop: 14 }}>
                  <h4 style={{ margin: "0 0 8px", color: "#183b5b" }}>Payment History</h4>
                  <table className="erp-table">
                    <thead><tr><th>Payment ID</th><th>Date</th><th>Method</th><th>Ref #</th><th>Amount</th></tr></thead>
                    <tbody>
                      {billPayments.map((p) => (
                        <tr key={p.paymentId}>
                          <td>{p.paymentId}</td><td>{p.paymentDate}</td><td>{p.paymentMethod}</td><td>{p.referenceNumber || "-"}</td><td>{formatCurrency(p.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
            <div className="erp-modal-footer erp-no-print">
              <button type="button" className="erp-btn-primary" onClick={() => window.print()}>
                <Printer size={16} /> Print Receipt
              </button>
              {(viewBill.status === "UNPAID" || viewBill.status === "PARTIALLY_PAID") && (
                <button className="erp-btn-secondary" onClick={() => openRecordPayment(viewBill)}>
                  <CreditCard size={16} /> Record Payment
                </button>
              )}
              <button className="erp-btn-secondary" onClick={() => setViewBill(null)}>Close</button>
            </div>
          </div>
        </div>
      )}

      {payOpen && (
        <div className="erp-modal-backdrop">
          <div className="erp-modal">
            <header>
              <div>
                <p className="erp-eyebrow">RECORD PAYMENT</p>
                <h2>Pay Bill {payForm.billNumber}</h2>
              </div>
              <button className="erp-modal-close" onClick={() => setPayOpen(false)}><X size={20} /></button>
            </header>
            <form noValidate onSubmit={handleRecordPayment}>
              <div className="erp-modal-body">
                <div className="erp-form-grid">
                  <div className="erp-field">
                    <label>Payment Date *</label>
                    <input type="date" value={payForm.paymentDate} aria-invalid={!!payErrors.paymentDate} onChange={(e) => { setPayForm({ ...payForm, paymentDate: e.target.value }); setPayErrors((p) => ({ ...p, paymentDate: "" })); }} />
                    {payErrors.paymentDate && <span className="erp-field-error">{payErrors.paymentDate}</span>}
                  </div>
                  <div className="erp-field">
                    <label>Amount (₹) *</label>
                    <input type="number" step="0.01" min="0.01" value={payForm.amount} aria-invalid={!!payErrors.amount} onChange={(e) => { setPayForm({ ...payForm, amount: e.target.value }); setPayErrors((p) => ({ ...p, amount: "" })); }} />
                    {payErrors.amount && <span className="erp-field-error">{payErrors.amount}</span>}
                  </div>
                  <div className="erp-field">
                    <label>Method *</label>
                    <select value={payForm.paymentMethod} aria-invalid={!!payErrors.paymentMethod} onChange={(e) => { setPayForm({ ...payForm, paymentMethod: e.target.value }); setPayErrors((p) => ({ ...p, paymentMethod: "" })); }}>
                      <option value="CASH">Cash</option>
                      <option value="UPI">UPI</option>
                      <option value="CARD">Card</option>
                      <option value="BANK_TRANSFER">Bank Transfer</option>
                    </select>
                    {payErrors.paymentMethod && <span className="erp-field-error">{payErrors.paymentMethod}</span>}
                  </div>
                  <div className="erp-field">
                    <label>Reference Number</label>
                    <input value={payForm.referenceNumber} aria-invalid={!!payErrors.referenceNumber} onChange={(e) => { setPayForm({ ...payForm, referenceNumber: e.target.value }); setPayErrors((p) => ({ ...p, referenceNumber: "" })); }} placeholder="UPI/Txn/Cheque ref" />
                    {payErrors.referenceNumber && <span className="erp-field-error">{payErrors.referenceNumber}</span>}
                  </div>
                  <div className="erp-field erp-field-full">
                    <label>Notes</label>
                    <input value={payForm.notes} aria-invalid={!!payErrors.notes} onChange={(e) => { setPayForm({ ...payForm, notes: e.target.value }); setPayErrors((p) => ({ ...p, notes: "" })); }} placeholder="Optional payment note" />
                    {payErrors.notes && <span className="erp-field-error">{payErrors.notes}</span>}
                  </div>
                </div>
              </div>
              <div className="erp-modal-footer">
                <button type="button" className="erp-btn-secondary" onClick={() => setPayOpen(false)}>Cancel</button>
                <button type="submit" className="erp-btn-primary" disabled={saving}>{saving ? "Recording..." : "Record Payment"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}

export default BillingManagement;
