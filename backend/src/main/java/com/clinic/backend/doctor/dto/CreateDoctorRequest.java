package com.clinic.backend.doctor.dto;

import jakarta.validation.constraints.*;

import java.time.LocalDate;

public record CreateDoctorRequest(
        @NotBlank @Size(max = 120) String fullName,
        @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Pattern(regexp = "^(?=(?:\\\\D*\\\\d){10,15}\\\\D*$)[0-9+() .-]{10,20}$", message = "Enter a phone number containing 10 to 15 digits") String phone,
        @NotBlank @Size(max = 100) String qualification,
        @NotBlank @Size(max = 100) String specialization,
        @NotNull @Min(0) @Max(60) Integer experience,
        @NotBlank @Pattern(regexp = "^[A-Za-z0-9][A-Za-z0-9/-]{3,29}$", message = "Use 4–30 letters, numbers, / or -") String registrationNumber,
        @NotNull @FutureOrPresent LocalDate joiningDate,
        @NotBlank @Size(min = 8, max = 72) String temporaryPassword
) {}
