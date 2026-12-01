package com.clinic.backend.patient.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record PatientPersonalRequest(
        @NotBlank @Size(max = 120) String fullName,
        @NotNull @Past LocalDate dateOfBirth,
        @NotBlank @Pattern(regexp = "^(Male|Female|Other)$") String gender,
        @NotBlank @Pattern(regexp = "^(?=(?:\\D*\\d){10,15}\\D*$)[0-9+() .-]{10,20}$",
                message = "Enter a phone number containing 10 to 15 digits") String phone,
        @Email @Size(max = 254) String email,
        @Size(max = 500) String address,
        @Pattern(regexp = "^(|A\\+|A-|B\\+|B-|AB\\+|AB-|O\\+|O-)$",
                message = "Choose a valid blood group") String bloodGroup
) {}
