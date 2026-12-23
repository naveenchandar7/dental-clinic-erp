package com.clinic.backend.appointment.dto;

public record ReceptionDoctorLookupResponse(
        String doctorId,
        String fullName,
        String specialization,
        String status
) {}
