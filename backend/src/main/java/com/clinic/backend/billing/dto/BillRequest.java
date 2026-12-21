package com.clinic.backend.billing.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record BillRequest(
    @NotBlank(message = "Patient is required")
    String patientId,
    @NotNull(message = "Bill date is required")
    LocalDate billDate,
    @DecimalMin(value = "0.00", message = "Discount cannot be negative")
    BigDecimal discount,
    @DecimalMin(value = "0.00", message = "Tax cannot be negative")
    BigDecimal tax,
    @Size(max = 1000, message = "Notes must be 1000 characters or less")
    String notes,
    @NotEmpty(message = "At least one bill item is required")
    @Valid
    List<BillItemRequest> items
) {}
