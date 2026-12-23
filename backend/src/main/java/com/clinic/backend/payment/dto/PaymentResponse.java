package com.clinic.backend.payment.dto;

import com.clinic.backend.billing.Bill;
import com.clinic.backend.billing.BillStatus;
import com.clinic.backend.payment.Payment;
import com.clinic.backend.payment.PaymentMethod;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record PaymentResponse(
    String paymentId,
    String billNumber,
    String patientId,
    String patientName,
    LocalDate paymentDate,
    BigDecimal amount,
    PaymentMethod paymentMethod,
    String referenceNumber,
    String notes,
    String recordedBy,
    BigDecimal billTotalAmount,
    BigDecimal billPaidAmount,
    BigDecimal billBalance,
    BillStatus billStatus,
    LocalDateTime createdAt
) {
    public static PaymentResponse from(Payment payment) {
        Bill bill = payment.getBill();
        return new PaymentResponse(
            payment.getPaymentId(),
            bill.getBillNumber(),
            bill.getPatient().getPatientId(),
            bill.getPatient().getFullName(),
            payment.getPaymentDate(),
            payment.getAmount(),
            payment.getPaymentMethod(),
            payment.getReferenceNumber(),
            payment.getNotes(),
            payment.getRecordedBy(),
            bill.getTotalAmount(),
            bill.getPaidAmount(),
            bill.getBalance(),
            bill.getStatus(),
            payment.getCreatedAt()
        );
    }
}
