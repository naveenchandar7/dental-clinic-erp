package com.clinic.backend.appointment.dto;

import com.clinic.backend.appointment.AppointmentStatus;
import jakarta.validation.constraints.NotNull;

public record AppointmentStatusRequest(@NotNull AppointmentStatus status) {}
