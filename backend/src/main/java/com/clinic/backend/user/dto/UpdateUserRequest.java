package com.clinic.backend.user.dto;

import com.clinic.backend.user.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record UpdateUserRequest(
    @NotBlank(message = "Full name is required")
    @Size(max = 120, message = "Full name must be 120 characters or less")
    String fullName,
    @NotNull(message = "Role is required")
    Role role,
    boolean active
) {}
