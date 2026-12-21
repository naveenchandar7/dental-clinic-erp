package com.clinic.backend.billing.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record BillItemRequest(
    String treatmentId,
    @NotBlank(message = "Item description is required")
    @Size(max = 255, message = "Description must be 255 characters or less")
    String description,
    @Min(value = 1, message = "Quantity must be at least 1")
    int quantity,
    @NotNull(message = "Unit price is required")
    @DecimalMin(value = "0.01", message = "Unit price must be greater than 0")
    BigDecimal unitPrice
) {}
