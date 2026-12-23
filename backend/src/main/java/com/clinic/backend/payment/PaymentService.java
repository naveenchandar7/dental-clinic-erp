package com.clinic.backend.payment;

import com.clinic.backend.audit.AuditLogService;
import com.clinic.backend.billing.Bill;
import com.clinic.backend.billing.BillRepository;
import com.clinic.backend.billing.BillStatus;
import com.clinic.backend.payment.dto.PaymentRequest;
import com.clinic.backend.payment.dto.PaymentResponse;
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
public class PaymentService {
    private final PaymentRepository payments;
    private final BillRepository bills;
    private final AuditLogService auditLogService;

    public PaymentService(PaymentRepository payments, BillRepository bills, AuditLogService auditLogService) {
        this.payments = payments;
        this.bills = bills;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> findAll(String search, PaymentMethod method, LocalDate fromDate, LocalDate toDate) {
        String term = search == null ? "" : search.trim().toLowerCase();
        return payments.findAllByOrderByPaymentDateDescIdDesc().stream()
            .filter(p -> method == null || p.getPaymentMethod() == method)
            .filter(p -> fromDate == null || !p.getPaymentDate().isBefore(fromDate))
            .filter(p -> toDate == null || !p.getPaymentDate().isAfter(toDate))
            .filter(p -> term.isEmpty()
                || p.getPaymentId().toLowerCase().contains(term)
                || p.getBill().getBillNumber().toLowerCase().contains(term)
                || p.getBill().getPatient().getFullName().toLowerCase().contains(term)
                || (p.getReferenceNumber() != null && p.getReferenceNumber().toLowerCase().contains(term)))
            .map(PaymentResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> findByBill(String billNumber) {
        return payments.findByBill_BillNumberOrderByPaymentDateDescIdDesc(billNumber).stream()
            .map(PaymentResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public PaymentResponse findByPaymentId(String paymentId) {
        Payment payment = payments.findByPaymentId(paymentId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Payment record not found"));
        return PaymentResponse.from(payment);
    }

    @Transactional
    public PaymentResponse recordPayment(PaymentRequest request, String recordedBy) {
        Bill bill = bills.findByBillNumber(request.billNumber().trim())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Bill not found"));

        if (bill.getStatus() == BillStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot record payment for a cancelled bill");
        }
        BigDecimal currentPaid = payments.sumByBillId(bill.getId());
        BigDecimal remainingBalance = bill.getTotalAmount().subtract(currentPaid).setScale(2, RoundingMode.HALF_UP);
        if (bill.getStatus() == BillStatus.PAID || remainingBalance.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This bill is already fully paid");
        }

        BigDecimal amount = request.amount().setScale(2, RoundingMode.HALF_UP);
        if (amount.compareTo(remainingBalance) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Payment amount (" + amount + ") exceeds outstanding balance (" + remainingBalance + ")");
        }

        String paymentId = "PAY-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Payment payment = new Payment(
            paymentId,
            bill,
            request.paymentDate(),
            amount,
            request.paymentMethod(),
            clean(request.referenceNumber()),
            clean(request.notes()),
            recordedBy
        );
        Payment saved = payments.save(payment);

        BigDecimal updatedPaid = payments.sumByBillId(bill.getId()).setScale(2, RoundingMode.HALF_UP);
        bill.applyPaymentTotal(updatedPaid);
        bills.save(bill);

        auditLogService.log(recordedBy, null, "PAYMENT", "PAYMENT", saved.getPaymentId(),
            "Recorded " + saved.getPaymentMethod() + " payment of " + saved.getAmount() + " for bill " + bill.getBillNumber());

        return PaymentResponse.from(saved);
    }

    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
