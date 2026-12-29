package com.clinic.backend.doctor.dto;

import com.clinic.backend.doctor.Doctor;

import java.time.LocalDate;

public record DoctorResponse(
        String doctorId,
        String fullName,
        String email,
        String phone,
        String qualification,
        String specialization,
        int experience,
        String registrationNumber,
        LocalDate joiningDate,
        String status,
        String username,
        boolean accountActive,
        boolean accountLocked,
        boolean mustChangePassword
) {
    public static DoctorResponse from(Doctor doctor) {
        return new DoctorResponse(
                doctor.getDoctorId(),
                doctor.getFullName(),
                doctor.getEmail(),
                doctor.getPhone(),
                doctor.getQualification(),
                doctor.getSpecialization(),
                doctor.getExperience(),
                doctor.getRegistrationNumber(),
                doctor.getJoiningDate(),
                doctor.getStatus(),
                doctor.getUser() != null ? doctor.getUser().getUsername() : null,
                doctor.getUser() != null && doctor.getUser().isActive(),
                doctor.getUser() != null && doctor.getUser().isLocked(),
                doctor.getUser() != null && doctor.getUser().isMustChangePassword()
        );
    }
}
