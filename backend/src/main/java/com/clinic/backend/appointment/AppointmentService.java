package com.clinic.backend.appointment;

import com.clinic.backend.appointment.dto.*;
import com.clinic.backend.doctor.Doctor;
import com.clinic.backend.doctor.DoctorRepository;
import com.clinic.backend.patient.Patient;
import com.clinic.backend.patient.PatientRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;

@Service
public class AppointmentService {
    private final AppointmentRepository appointments;
    private final PatientRepository patients;
    private final DoctorRepository doctors;

    public AppointmentService(AppointmentRepository appointments, PatientRepository patients, DoctorRepository doctors) {
        this.appointments = appointments;
        this.patients = patients;
        this.doctors = doctors;
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> findAll() {
        return appointments.findAllByOrderByAppointmentDateDescStartTimeDesc()
            .stream().map(AppointmentResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<AppointmentResponse> findForDoctor(String email) {
        return appointments.findByDoctor_EmailIgnoreCaseOrderByAppointmentDateDescStartTimeDesc(email)
            .stream().map(AppointmentResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public AppointmentResponse findById(String id) { return AppointmentResponse.from(get(id)); }

    @Transactional
    public AppointmentResponse create(AppointmentRequest request) {
        Patient patient = activePatient(request.patientId());
        Doctor doctor = activeDoctor(request.doctorId());
        validateTime(request);
        ensureAvailable(request, null);
        String id = "APT" + String.format("%06d", appointments.count() + 1);
        return AppointmentResponse.from(appointments.save(new Appointment(id, patient, doctor,
            request.appointmentDate(), request.startTime(), request.endTime(), clean(request.reason()))));
    }

    @Transactional
    public AppointmentResponse update(String id, AppointmentRequest request) {
        Appointment appointment = get(id);
        if (appointment.getStatus() != AppointmentStatus.SCHEDULED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only scheduled appointments can be rescheduled");
        }
        Patient patient = activePatient(request.patientId());
        Doctor doctor = activeDoctor(request.doctorId());
        validateTime(request);
        ensureAvailable(request, id);
        appointment.reschedule(patient, doctor, request.appointmentDate(), request.startTime(),
            request.endTime(), clean(request.reason()));
        return AppointmentResponse.from(appointments.save(appointment));
    }

    @Transactional
    public AppointmentResponse changeStatus(String id, AppointmentStatus status) {
        Appointment appointment = get(id);
        if (appointment.getStatus() == AppointmentStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A cancelled appointment cannot be changed");
        }
        if (appointment.getStatus() == AppointmentStatus.COMPLETED && status != AppointmentStatus.COMPLETED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A completed appointment cannot be changed");
        }
        appointment.changeStatus(status);
        return AppointmentResponse.from(appointments.save(appointment));
    }

    private void ensureAvailable(AppointmentRequest r, String currentId) {
        boolean doctorBusy = appointments.existsByDoctor_DoctorIdAndAppointmentDateAndStatusNotAndStartTimeLessThanAndEndTimeGreaterThan(
            r.doctorId(), r.appointmentDate(), AppointmentStatus.CANCELLED, r.endTime(), r.startTime());
        boolean patientBusy = appointments.existsByPatient_PatientIdAndAppointmentDateAndStatusNotAndStartTimeLessThanAndEndTimeGreaterThan(
            r.patientId(), r.appointmentDate(), AppointmentStatus.CANCELLED, r.endTime(), r.startTime());
        if (currentId != null) {
            Appointment current = get(currentId);
            if (current.getDoctor().getDoctorId().equals(r.doctorId())
                && current.getAppointmentDate().equals(r.appointmentDate())
                && current.getStartTime().isBefore(r.endTime()) && current.getEndTime().isAfter(r.startTime())) {
                doctorBusy = hasOtherDoctorConflict(r, currentId);
            }
            if (current.getPatient().getPatientId().equals(r.patientId())
                && current.getAppointmentDate().equals(r.appointmentDate())
                && current.getStartTime().isBefore(r.endTime()) && current.getEndTime().isAfter(r.startTime())) {
                patientBusy = hasOtherPatientConflict(r, currentId);
            }
        }
        if (doctorBusy) throw new ResponseStatusException(HttpStatus.CONFLICT, "Doctor already has an appointment during this time");
        if (patientBusy) throw new ResponseStatusException(HttpStatus.CONFLICT, "Patient already has an appointment during this time");
    }

    private boolean hasOtherDoctorConflict(AppointmentRequest r, String id) {
        return appointments.findAll().stream().anyMatch(a -> !a.getAppointmentId().equals(id)
            && a.getDoctor().getDoctorId().equals(r.doctorId()) && a.getAppointmentDate().equals(r.appointmentDate())
            && a.getStatus() != AppointmentStatus.CANCELLED && a.getStartTime().isBefore(r.endTime())
            && a.getEndTime().isAfter(r.startTime()));
    }

    private boolean hasOtherPatientConflict(AppointmentRequest r, String id) {
        return appointments.findAll().stream().anyMatch(a -> !a.getAppointmentId().equals(id)
            && a.getPatient().getPatientId().equals(r.patientId()) && a.getAppointmentDate().equals(r.appointmentDate())
            && a.getStatus() != AppointmentStatus.CANCELLED && a.getStartTime().isBefore(r.endTime())
            && a.getEndTime().isAfter(r.startTime()));
    }

    private void validateTime(AppointmentRequest r) {
        if (!r.startTime().isBefore(r.endTime())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End time must be after start time");
        }
        if (r.appointmentDate().isEqual(LocalDate.now()) && !r.startTime().isAfter(java.time.LocalTime.now())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Appointment start time must be in the future");
        }
    }

    private Patient activePatient(String id) {
        Patient p = patients.findByPatientId(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));
        if (!"Active".equalsIgnoreCase(p.getStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT, "Patient is inactive");
        return p;
    }

    private Doctor activeDoctor(String id) {
        Doctor d = doctors.findByDoctorId(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));
        if (!"Active".equalsIgnoreCase(d.getStatus())) throw new ResponseStatusException(HttpStatus.CONFLICT, "Doctor is inactive");
        return d;
    }

    private Appointment get(String id) {
        return appointments.findByAppointmentId(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));
    }

    private String clean(String value) { return value == null || value.isBlank() ? null : value.trim(); }
}
