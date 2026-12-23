package com.clinic.backend.appointment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    List<Appointment> findAllByOrderByAppointmentDateDescStartTimeDesc();

    Optional<Appointment> findByAppointmentId(String appointmentId);

    List<Appointment> findByDoctor_EmailIgnoreCaseOrderByAppointmentDateDescStartTimeDesc(String email);

    boolean existsByDoctor_DoctorIdAndAppointmentDateAndStatusNotAndStartTimeLessThanAndEndTimeGreaterThan(
            String doctorId, LocalDate date, AppointmentStatus excludedStatus, LocalTime requestedEnd, LocalTime requestedStart);

    boolean existsByDoctor_DoctorIdAndAppointmentDateAndStatusNotAndAppointmentIdNotAndStartTimeLessThanAndEndTimeGreaterThan(
            String doctorId, LocalDate date, AppointmentStatus excludedStatus, String appointmentId, LocalTime requestedEnd, LocalTime requestedStart);

    boolean existsByPatient_PatientIdAndAppointmentDateAndStatusNotAndAppointmentIdNotAndStartTimeLessThanAndEndTimeGreaterThan(
            String patientId, LocalDate date, AppointmentStatus excludedStatus, String appointmentId, LocalTime requestedEnd, LocalTime requestedStart);

    boolean existsByPatient_PatientIdAndAppointmentDateAndStatusNotAndStartTimeLessThanAndEndTimeGreaterThan(
            String patientId, LocalDate date, AppointmentStatus excludedStatus, LocalTime requestedEnd, LocalTime requestedStart);
}
