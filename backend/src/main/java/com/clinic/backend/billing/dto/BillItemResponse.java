package com.clinic.backend.billing.dto;

import com.clinic.backend.billing.BillItem;
import java.math.BigDecimal;

public record BillItemResponse(
    Long id,
    String treatmentId,
    String description,
    int quantity,
    BigDecimal unitPrice,
    BigDecimal amount
) {
    public static BillItemResponse from(BillItem item) {
        return new BillItemResponse(
            item.getId(),
            item.getTreatment() != null ? item.getTreatment().getTreatmentId() : null,
            item.getDescription(),
            item.getQuantity(),
            item.getUnitPrice(),
            item.getAmount()
        );
    }
}
