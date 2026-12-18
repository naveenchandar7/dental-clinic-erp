package com.clinic.backend.treatment.dto;

import com.clinic.backend.treatment.TreatmentStatus;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record TreatmentRequest(
    @NotBlank(message = "Patient is required") String patientId,
    String doctorId,
    @NotNull(message = "Treatment date is required") LocalDate treatmentDate,
    @NotBlank(message = "Procedure name is required") @Size(max = 120) String procedureName,
    @Size(max = 30) String toothNumber,
    @Size(max = 500) String diagnosis,
    @Size(max = 2000) String notes,
    @NotNull(message = "Amount is required") @DecimalMin(value = "0.00", message = "Amount cannot be negative") BigDecimal amount,
    @NotNull(message = "Treatment status is required") TreatmentStatus status
) { }
