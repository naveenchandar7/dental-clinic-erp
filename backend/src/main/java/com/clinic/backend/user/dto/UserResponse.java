package com.clinic.backend.user.dto;

import com.clinic.backend.doctor.Doctor;
import com.clinic.backend.user.Role;
import com.clinic.backend.user.User;
import java.time.LocalDateTime;

public record UserResponse(
    Long id,
    String username,
    String fullName,
    Role role,
    boolean active,
    boolean locked,
    boolean mustChangePassword,
    String linkedDoctorId,
    String linkedDoctorName,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    public static UserResponse from(User user, Doctor doctor) {
        return new UserResponse(
            user.getId(),
            user.getUsername(),
            user.getFullName(),
            user.getRole(),
            user.isActive(),
            user.isLocked(),
            user.isMustChangePassword(),
            doctor != null ? doctor.getDoctorId() : null,
            doctor != null ? doctor.getFullName() : null,
            user.getCreatedAt(),
            user.getUpdatedAt()
        );
    }
}
