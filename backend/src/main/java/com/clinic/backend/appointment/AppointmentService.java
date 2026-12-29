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
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;
import java.util.UUID;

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
    public AppointmentResponse findById(String id) {
        return AppointmentResponse.from(get(id));
    }

    @Transactional
    public AppointmentResponse create(AppointmentRequest request) {
        Patient patient = activePatient(request.patientId());
        Doctor doctor = activeDoctor(request.doctorId());
        validateTime(request);
        ensureAvailable(request, null);
        String id = "APT" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        return AppointmentResponse.from(appointments.save(new Appointment(id, patient, doctor,
                request.appointmentDate(), request.appointmentTime(), request.appointmentTime(), clean(request.reason()))));
    }

    @Transactional
    public AppointmentResponse update(String id, AppointmentRequest request) {
        Appointment appointment = get(id);
        if (appointment.getStatus() != AppointmentStatus.SCHEDULED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Only scheduled appointments can be rescheduled. Checked-in, in-consultation, or completed visits cannot be rescheduled.");
        }
        Patient patient = activePatient(request.patientId());
        Doctor doctor = activeDoctor(request.doctorId());
        validateTime(request);
        ensureAvailable(request, id);
        appointment.reschedule(patient, doctor, request.appointmentDate(), request.appointmentTime(),
                request.appointmentTime(), clean(request.reason()));
        return AppointmentResponse.from(appointments.save(appointment));
    }

    @Transactional
    public AppointmentResponse changeStatus(String id, AppointmentStatus status) {
        Appointment appointment = get(id);
        AppointmentStatus current = appointment.getStatus();
        if (current == AppointmentStatus.CANCELLED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This appointment is already cancelled and cannot be updated.");
        }
        if (current == AppointmentStatus.COMPLETED && status != AppointmentStatus.COMPLETED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A completed appointment cannot be changed.");
        }
        if (current == AppointmentStatus.CHECKED_IN && status == AppointmentStatus.NO_SHOW) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A checked-in patient cannot be marked as no-show.");
        }
        if (current == AppointmentStatus.IN_CONSULTATION && (status == AppointmentStatus.CANCELLED || status == AppointmentStatus.NO_SHOW)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot cancel or mark no-show while the patient is in consultation with the doctor.");
        }
        appointment.changeStatus(status);
        return AppointmentResponse.from(appointments.save(appointment));
    }

    @Transactional
    public AppointmentResponse changeStatusForDoctor(String id, AppointmentStatus status, String doctorEmail) {
        Appointment appointment = get(id);
        if (!appointment.getDoctor().getEmail().equalsIgnoreCase(doctorEmail)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only update your own scheduled appointments.");
        }
        AppointmentStatus current = appointment.getStatus();
        if (current == AppointmentStatus.CANCELLED || current == AppointmentStatus.NO_SHOW) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cancelled or no-show appointments cannot be updated.");
        }
        if (current == AppointmentStatus.COMPLETED && status != AppointmentStatus.COMPLETED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This consultation is already completed.");
        }
        if (status != AppointmentStatus.IN_CONSULTATION && status != AppointmentStatus.COMPLETED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Doctors can only start a consultation or mark a visit as completed.");
        }
        appointment.changeStatus(status);
        return AppointmentResponse.from(appointments.save(appointment));
    }

    private void ensureAvailable(AppointmentRequest r, String currentId) {
        boolean doctorBusy = currentId == null
                ? appointments.existsByDoctor_DoctorIdAndAppointmentDateAndStatusNotAndStartTime(
                r.doctorId(), r.appointmentDate(), AppointmentStatus.CANCELLED, r.appointmentTime())
                : appointments.existsByDoctor_DoctorIdAndAppointmentDateAndStatusNotAndAppointmentIdNotAndStartTime(
                r.doctorId(), r.appointmentDate(), AppointmentStatus.CANCELLED, currentId, r.appointmentTime());

        boolean patientBusy = currentId == null
                ? appointments.existsByPatient_PatientIdAndAppointmentDateAndStatusNotAndStartTime(
                r.patientId(), r.appointmentDate(), AppointmentStatus.CANCELLED, r.appointmentTime())
                : appointments.existsByPatient_PatientIdAndAppointmentDateAndStatusNotAndAppointmentIdNotAndStartTime(
                r.patientId(), r.appointmentDate(), AppointmentStatus.CANCELLED, currentId, r.appointmentTime());

        if (doctorBusy)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Doctor already has an appointment at this time");
        if (patientBusy)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Patient already has an appointment at this time");
    }

    private void validateTime(AppointmentRequest r) {
                ZonedDateTime clinicNow = ZonedDateTime.now(ZoneId.of("Asia/Kolkata"));
        LocalDate clinicDate = clinicNow.toLocalDate();
        java.time.LocalTime clinicTime = clinicNow.toLocalTime();
        if (r.appointmentDate().isBefore(clinicDate)
                || (r.appointmentDate().isEqual(clinicDate) && !r.appointmentTime().isAfter(clinicTime))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Please select a future appointment date and appointment time (India time)");
        }
    }

    private Patient activePatient(String id) {
        Patient p = patients.findByPatientId(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));
        if (!"Active".equalsIgnoreCase(p.getStatus()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Patient is inactive");
        return p;
    }

    private Doctor activeDoctor(String id) {
        Doctor d = doctors.findByDoctorId(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));
        if (!"Active".equalsIgnoreCase(d.getStatus()))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Doctor is inactive");
        return d;
    }

    private Appointment get(String id) {
        return appointments.findByAppointmentId(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));
    }

    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
