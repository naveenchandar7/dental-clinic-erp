package com.clinic.backend.billing.dto;

import com.clinic.backend.billing.Bill;
import com.clinic.backend.billing.BillStatus;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record BillResponse(
    String billNumber,
    String patientId,
    String patientName,
    String patientPhone,
    LocalDate billDate,
    BigDecimal subtotal,
    BigDecimal discount,
    BigDecimal tax,
    BigDecimal totalAmount,
    BigDecimal paidAmount,
    BigDecimal balance,
    BillStatus status,
    String notes,
    List<BillItemResponse> items,
    LocalDateTime createdAt
) {
    public static BillResponse from(Bill bill) {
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
            bill.getPaidAmount(),
            bill.getBalance(),
            bill.getStatus(),
            bill.getNotes(),
            bill.getItems().stream().map(BillItemResponse::from).toList(),
            bill.getCreatedAt()
        );
    }
}
