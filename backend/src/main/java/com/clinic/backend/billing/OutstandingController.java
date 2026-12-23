package com.clinic.backend.billing;

import com.clinic.backend.billing.dto.BillResponse;
import com.clinic.backend.payment.PaymentRepository;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/outstanding")
public class OutstandingController {
    private final BillRepository bills;
    private final PaymentRepository payments;

    public OutstandingController(BillRepository bills, PaymentRepository payments) {
        this.bills = bills;
        this.payments = payments;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public Map<String, Object> getOutstanding(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) BillStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate) {
        String term = search == null ? "" : search.trim().toLowerCase();
        List<BillStatus> targetStatuses = status != null
            ? List.of(status)
            : List.of(BillStatus.UNPAID, BillStatus.PARTIALLY_PAID);

        List<BillResponse> outstandingBills = bills.findByStatusInOrderByBillDateDescIdDesc(targetStatuses).stream()
            .filter(b -> b.getStatus() == BillStatus.UNPAID || b.getStatus() == BillStatus.PARTIALLY_PAID)
            .filter(b -> fromDate == null || !b.getBillDate().isBefore(fromDate))
            .filter(b -> toDate == null || !b.getBillDate().isAfter(toDate))
            .filter(b -> term.isEmpty()
                || b.getBillNumber().toLowerCase().contains(term)
                || b.getPatient().getFullName().toLowerCase().contains(term)
                || b.getPatient().getPatientId().toLowerCase().contains(term))
            .map(bill -> {
                BigDecimal actualPaid = payments.sumByBillId(bill.getId());
                BigDecimal balance = bill.getTotalAmount().subtract(actualPaid).max(BigDecimal.ZERO);
                return new BillResponse(
                    bill.getBillNumber(),
                    bill.getPatient().getPatientId(),
                    bill.getPatient().getFullName(),
                    bill.getPatient().getPhone(),
                    bill.getBillDate(),
                    bill.getSubtotal(),
                    bill.getDiscount(),
                    bill.getTax(),
                    bill.getTotalAmount(),
                    actualPaid,
                    balance,
                    bill.getStatus(),
                    bill.getNotes(),
                    List.of(),
                    bill.getCreatedAt()
                );
            })
            .filter(b -> b.balance().compareTo(BigDecimal.ZERO) > 0)
            .toList();

        BigDecimal totalBilled = outstandingBills.stream()
            .map(BillResponse::totalAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalPaid = outstandingBills.stream()
            .map(BillResponse::paidAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalOutstanding = outstandingBills.stream()
            .map(BillResponse::balance)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, PatientSummary> byPatient = new LinkedHashMap<>();
        for (BillResponse b : outstandingBills) {
            byPatient.compute(b.patientId(), (k, existing) -> existing == null
                ? new PatientSummary(b.patientId(), b.patientName(), b.patientPhone(), 1, b.totalAmount(), b.paidAmount(), b.balance())
                : new PatientSummary(b.patientId(), b.patientName(), b.patientPhone(), existing.billCount() + 1,
                    existing.totalBilled().add(b.totalAmount()),
                    existing.totalPaid().add(b.paidAmount()),
                    existing.totalBalance().add(b.balance())));
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalBilled", totalBilled);
        result.put("totalPaid", totalPaid);
        result.put("totalOutstanding", totalOutstanding);
        result.put("billCount", outstandingBills.size());
        result.put("bills", outstandingBills);
        result.put("patientSummaries", byPatient.values());
        return result;
    }

    public record PatientSummary(
        String patientId,
        String patientName,
        String patientPhone,
        int billCount,
        BigDecimal totalBilled,
        BigDecimal totalPaid,
        BigDecimal totalBalance
    ) {}
}
