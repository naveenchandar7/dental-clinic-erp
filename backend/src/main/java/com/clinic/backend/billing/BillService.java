package com.clinic.backend.billing;

import com.clinic.backend.audit.AuditLogService;
import com.clinic.backend.billing.dto.BillItemRequest;
import com.clinic.backend.billing.dto.BillRequest;
import com.clinic.backend.billing.dto.BillResponse;
import com.clinic.backend.patient.Patient;
import com.clinic.backend.patient.PatientRepository;
import com.clinic.backend.treatment.Treatment;
import com.clinic.backend.treatment.TreatmentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class BillService {
    private final BillRepository bills;
    private final PatientRepository patients;
    private final TreatmentRepository treatments;
    private final AuditLogService auditLogService;

    public BillService(BillRepository bills, PatientRepository patients, TreatmentRepository treatments, AuditLogService auditLogService) {
        this.bills = bills;
        this.patients = patients;
        this.treatments = treatments;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<BillResponse> findAll(String search, BillStatus status, LocalDate fromDate, LocalDate toDate) {
        String term = search == null ? "" : search.trim().toLowerCase();
        return bills.findAllByOrderByBillDateDescIdDesc().stream()
            .filter(b -> status == null || b.getStatus() == status)
            .filter(b -> fromDate == null || !b.getBillDate().isBefore(fromDate))
            .filter(b -> toDate == null || !b.getBillDate().isAfter(toDate))
            .filter(b -> term.isEmpty()
                || b.getBillNumber().toLowerCase().contains(term)
                || b.getPatient().getFullName().toLowerCase().contains(term)
                || b.getPatient().getPatientId().toLowerCase().contains(term))
            .map(BillResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public BillResponse findByBillNumber(String billNumber) {
        return BillResponse.from(getBill(billNumber));
    }

    @Transactional
    public BillResponse create(BillRequest request, String actor) {
        Patient patient = activePatient(request.patientId());
        ComputedTotals totals = computeTotals(request, patient);
        String billNumber = "INV-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();

        Bill bill = new Bill(
            billNumber,
            patient,
            request.billDate(),
            totals.subtotal(),
            totals.discount(),
            totals.tax(),
            totals.totalAmount(),
            clean(request.notes())
        );
        totals.items().forEach(bill::addItem);
        Bill saved = bills.save(bill);
        auditLogService.log(actor, null, "CREATE", "BILLING", saved.getBillNumber(),
            "Created bill for patient " + patient.getPatientId() + " total=" + saved.getTotalAmount());
        return BillResponse.from(saved);
    }

    @Transactional
    public BillResponse update(String billNumber, BillRequest request, String actor) {
        Bill bill = getBill(billNumber);
        if (bill.getStatus() == BillStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cancelled bills cannot be modified");
        }
        if (bill.getPaidAmount().compareTo(BigDecimal.ZERO) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Bills with recorded payments cannot be modified");
        }
        if (!bill.getPatient().getPatientId().equals(request.patientId())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient cannot be changed after bill creation");
        }

        ComputedTotals totals = computeTotals(request, bill.getPatient());
        bill.updateDetails(
            request.billDate(),
            totals.subtotal(),
            totals.discount(),
            totals.tax(),
            totals.totalAmount(),
            clean(request.notes())
        );
        bill.clearItems();
        totals.items().forEach(bill::addItem);
        Bill saved = bills.save(bill);
        auditLogService.log(actor, null, "UPDATE", "BILLING", saved.getBillNumber(),
            "Updated bill total=" + saved.getTotalAmount());
        return BillResponse.from(saved);
    }

    @Transactional
    public BillResponse cancel(String billNumber, String actor) {
        Bill bill = getBill(billNumber);
        if (bill.getStatus() == BillStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Bill is already cancelled");
        }
        if (bill.getPaidAmount().compareTo(BigDecimal.ZERO) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot cancel a bill that has recorded payments");
        }
        bill.cancel();
        Bill saved = bills.save(bill);
        auditLogService.log(actor, null, "CANCEL", "BILLING", saved.getBillNumber(), "Cancelled bill");
        return BillResponse.from(saved);
    }

    private ComputedTotals computeTotals(BillRequest request, Patient patient) {
        BigDecimal subtotal = BigDecimal.ZERO;
        List<BillItem> items = new java.util.ArrayList<>();

        for (BillItemRequest itemReq : request.items()) {
            Treatment treatment = null;
            if (itemReq.treatmentId() != null && !itemReq.treatmentId().isBlank()) {
                treatment = treatments.findByTreatmentId(itemReq.treatmentId().trim())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Treatment record not found: " + itemReq.treatmentId()));
                if (!treatment.getPatient().getId().equals(patient.getId())) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Treatment " + itemReq.treatmentId() + " does not belong to the selected patient");
                }
            }
            BigDecimal unitPrice = itemReq.unitPrice().setScale(2, RoundingMode.HALF_UP);
            BigDecimal lineAmount = unitPrice.multiply(BigDecimal.valueOf(itemReq.quantity())).setScale(2, RoundingMode.HALF_UP);
            subtotal = subtotal.add(lineAmount);
            items.add(new BillItem(treatment, itemReq.description().trim(), itemReq.quantity(), unitPrice, lineAmount));
        }

        BigDecimal discount = request.discount() != null
            ? request.discount().setScale(2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO;
        BigDecimal tax = request.tax() != null
            ? request.tax().setScale(2, RoundingMode.HALF_UP)
            : BigDecimal.ZERO;

        if (discount.compareTo(subtotal) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Discount cannot exceed subtotal");
        }
        BigDecimal totalAmount = subtotal.subtract(discount).add(tax).setScale(2, RoundingMode.HALF_UP);
        return new ComputedTotals(subtotal, discount, tax, totalAmount, items);
    }

    public Bill getBill(String billNumber) {
        return bills.findByBillNumber(billNumber)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bill not found"));
    }

    private Patient activePatient(String patientId) {
        Patient patient = patients.findByPatientId(patientId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));
        if (!"Active".equalsIgnoreCase(patient.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Patient is inactive");
        }
        return patient;
    }

    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private record ComputedTotals(
        BigDecimal subtotal,
        BigDecimal discount,
        BigDecimal tax,
        BigDecimal totalAmount,
        List<BillItem> items
    ) {}
}
