package com.clinic.backend.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AdminSetupRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 120, message = "Full name must not exceed 120 characters")
        String fullName,

        @NotBlank(message = "Username is required")
        @Size(max = 254, message = "Username must not exceed 254 characters")
        String username,

        @NotBlank(message = "Password is required")
        @Size(min = 12, message = "Password must contain at least 12 characters")
        String password,

        @NotBlank(message = "Confirm password is required")
        String confirmPassword
) {
}
