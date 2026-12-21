package com.clinic.backend.payment.dto;

import com.clinic.backend.payment.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record PaymentRequest(
    @NotBlank(message = "Bill number is required")
    String billNumber,
    @NotNull(message = "Payment date is required")
    LocalDate paymentDate,
    @NotNull(message = "Payment amount is required")
    @DecimalMin(value = "0.01", message = "Payment amount must be greater than 0")
    BigDecimal amount,
    @NotNull(message = "Payment method is required")
    PaymentMethod paymentMethod,
    @Size(max = 100, message = "Reference number must be 100 characters or less")
    String referenceNumber,
    @Size(max = 500, message = "Notes must be 500 characters or less")
    String notes
) {}
