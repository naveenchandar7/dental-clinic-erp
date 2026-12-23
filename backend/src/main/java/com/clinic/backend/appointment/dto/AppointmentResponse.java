package com.clinic.backend.appointment.dto;

import com.clinic.backend.appointment.Appointment;
import com.clinic.backend.appointment.AppointmentStatus;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

public record AppointmentResponse(
    String appointmentId,
    String patientId,
    String patientName,
    String doctorId,
    String doctorName,
    LocalDate appointmentDate,
    LocalTime startTime,
    LocalTime endTime,
    String reason,
    AppointmentStatus status,
    LocalDateTime createdAt,
    LocalDateTime updatedAt
) {
    public static AppointmentResponse from(Appointment a) {
        return new AppointmentResponse(a.getAppointmentId(), a.getPatient().getPatientId(),
            a.getPatient().getFullName(), a.getDoctor().getDoctorId(), a.getDoctor().getFullName(),
            a.getAppointmentDate(), a.getStartTime(), a.getEndTime(), a.getReason(),
            a.getStatus(), a.getCreatedAt(), a.getUpdatedAt());
    }
}
