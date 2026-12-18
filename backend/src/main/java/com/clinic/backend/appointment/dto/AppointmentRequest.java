package com.clinic.backend.appointment.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;

public record AppointmentRequest(
    @NotBlank(message = "Please select a patient") String patientId,
    @NotBlank(message = "Please select a doctor") String doctorId,
    @NotNull(message = "Please select an appointment date") @FutureOrPresent(message = "Appointment date cannot be in the past") LocalDate appointmentDate,
    @NotNull(message = "Please select a start time") LocalTime startTime,
    @NotNull(message = "Please select an end time") LocalTime endTime,
    @Size(max = 500, message = "Reason must be 500 characters or fewer") String reason
) {}
