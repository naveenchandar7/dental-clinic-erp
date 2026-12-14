package com.clinic.backend.appointment.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.LocalTime;

public record AppointmentRequest(
    @NotBlank String patientId,
    @NotBlank String doctorId,
    @NotNull @FutureOrPresent LocalDate appointmentDate,
    @NotNull LocalTime startTime,
    @NotNull LocalTime endTime,
    @Size(max = 500) String reason
) {}
