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

    List<Appointment> findByPatient_PatientIdOrderByAppointmentDateDescStartTimeDesc(String patientId);

    boolean existsByDoctor_DoctorIdAndAppointmentDateAndStatusNotAndStartTime(
            String doctorId, LocalDate date, AppointmentStatus excludedStatus, LocalTime appointmentTime);

    boolean existsByDoctor_DoctorIdAndAppointmentDateAndStatusNotAndAppointmentIdNotAndStartTime(
            String doctorId, LocalDate date, AppointmentStatus excludedStatus, String appointmentId, LocalTime appointmentTime);

    boolean existsByPatient_PatientIdAndAppointmentDateAndStatusNotAndAppointmentIdNotAndStartTime(
            String patientId, LocalDate date, AppointmentStatus excludedStatus, String appointmentId, LocalTime appointmentTime);

    boolean existsByPatient_PatientIdAndAppointmentDateAndStatusNotAndStartTime(
            String patientId, LocalDate date, AppointmentStatus excludedStatus, LocalTime appointmentTime);
}
