package com.clinic.backend.treatment.dto;

import com.clinic.backend.treatment.TreatmentStatus;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record TreatmentRequest(
    @NotBlank(message = "Patient is required") String patientId,
    String doctorId,
    @NotNull(message = "Treatment date is required") LocalDate treatmentDate,
    @NotBlank(message = "Procedure name is required") @Size(max = 120, message = "Procedure name must be 120 characters or fewer") String procedureName,
    @Size(max = 150, message = "Tooth selection must be 150 characters or fewer") String toothNumber,
    @Size(max = 500, message = "Diagnosis must be 500 characters or fewer") String diagnosis,
    @Size(max = 2000, message = "Notes must be 2000 characters or fewer") String notes,
    @NotNull(message = "Amount is required") @DecimalMin(value = "0.00", message = "Amount cannot be negative") BigDecimal amount,
    @NotNull(message = "Treatment status is required") TreatmentStatus status
) { }
