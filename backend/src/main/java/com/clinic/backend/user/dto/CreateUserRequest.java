package com.clinic.backend.user.dto;

import com.clinic.backend.user.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateUserRequest(
    @NotBlank(message = "Full name is required")
    @Size(max = 120, message = "Full name must be 120 characters or less")
    String fullName,
    @NotBlank(message = "Username is required")
    @Size(min = 3, max = 254, message = "Username must be between 3 and 254 characters")
    String username,
    @NotBlank(message = "Password is required")
    @Size(min = 8, max = 100, message = "Password must be at least 8 characters")
    String password,
    @NotNull(message = "Role is required")
    Role role
) {}
