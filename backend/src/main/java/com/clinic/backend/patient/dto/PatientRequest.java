package com.clinic.backend.patient.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record PatientRequest(
        @NotBlank @Size(max = 120) String fullName,
        @NotNull @Past LocalDate dateOfBirth,
        @NotBlank @Pattern(regexp = "^(Male|Female|Other)$") String gender,
        @NotBlank
        @Pattern(regexp = "^[6-9][0-9]{9}$",
                message = "Enter a valid 10-digit Indian mobile number") String phone,
        @Email @Size(max = 254) String email,
        @Size(max = 500) String address,
        @Pattern(regexp = "^(|A\\+|A-|B\\+|B-|AB\\+|AB-|O\\+|O-)$",
                message = "Choose a valid blood group") String bloodGroup,
        @Size(max = 1000) String allergies,
        @Size(max = 1500) String medicalConditions
) {}
