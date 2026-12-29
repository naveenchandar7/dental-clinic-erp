package com.clinic.backend.doctor.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record CreateDoctorRequest(
        @NotBlank(message = "Please enter the doctor's full name.")
        @Size(max = 120, message = "Full name must be 120 characters or fewer.")
        String fullName,
        @NotBlank(message = "Please enter the email address.")
        @Email(message = "Please enter a valid email address.")
        @Size(max = 254, message = "Email address must be 254 characters or fewer.")
        String email,
        @NotBlank(message = "Please enter the mobile number.")
        @Pattern(regexp = "^[6-9][0-9]{9}$",
                message = "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.")
        String phone,
        @NotBlank(message = "Please enter the qualification.")
        @Size(max = 100, message = "Qualification must be 100 characters or fewer.")
        String qualification,
        @NotBlank(message = "Please enter the specialization.")
        @Size(max = 100, message = "Specialization must be 100 characters or fewer.")
        String specialization,
        @NotNull(message = "Please enter years of experience.")
        @Min(value = 0, message = "Experience cannot be negative.")
        @Max(value = 60, message = "Experience must be 60 years or fewer.")
        Integer experience,
        @NotBlank(message = "Please enter the medical registration number.")
        @Pattern(regexp = "^[A-Za-z0-9][A-Za-z0-9/-]{3,29}$",
                message = "Registration number must be 4 to 30 letters, numbers, / or -.")
        String registrationNumber,
        @NotNull(message = "Please select the joining date.")
        @FutureOrPresent(message = "Joining date cannot be in the past.")
        LocalDate joiningDate,
        @NotBlank(message = "Please enter a temporary password.")
        @Size(min = 8, max = 72, message = "Temporary password must be between 8 and 72 characters.")
        String temporaryPassword
) {}
