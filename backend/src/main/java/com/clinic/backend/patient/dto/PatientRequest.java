package com.clinic.backend.patient.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record PatientRequest(
        @NotBlank(message = "Please enter the patient's full name.")
        @Size(max = 120, message = "Full name must be 120 characters or fewer.")
        String fullName,
        @NotNull(message = "Please select the date of birth.")
        @Past(message = "Date of birth must be in the past.")
        LocalDate dateOfBirth,
        @NotBlank(message = "Please select a gender.")
        @Pattern(regexp = "^(Male|Female|Other)$", message = "Please select Male, Female, or Other.")
        String gender,
        @NotBlank(message = "Please enter the mobile number.")
        @Pattern(regexp = "^[6-9][0-9]{9}$",
                message = "Enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9.")
        String phone,
        @Email(message = "Please enter a valid email address.")
        @Size(max = 254, message = "Email address must be 254 characters or fewer.")
        String email,
        @Size(max = 500, message = "Address must be 500 characters or fewer.")
        String address,
        @Pattern(regexp = "^(|A\\+|A-|B\\+|B-|AB\\+|AB-|O\\+|O-)$",
                message = "Please choose a valid blood group.")
        String bloodGroup,
        @Size(max = 1000, message = "Allergies must be 1000 characters or fewer.")
        String allergies,
        @Size(max = 1500, message = "Medical conditions must be 1500 characters or fewer.")
        String medicalConditions
) {}
