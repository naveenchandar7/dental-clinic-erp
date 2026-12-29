package com.clinic.backend.appointment;

import com.clinic.backend.appointment.dto.AppointmentResponse;
import com.clinic.backend.appointment.dto.AppointmentStatusRequest;
import com.clinic.backend.audit.AuditLogService;
import com.clinic.backend.followup.FollowUp;
import com.clinic.backend.followup.FollowUpRepository;
import com.clinic.backend.followup.FollowUpStatus;
import com.clinic.backend.treatment.Treatment;
import com.clinic.backend.treatment.TreatmentRepository;
import com.clinic.backend.treatment.TreatmentStatus;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/doctor/appointments")
public class DoctorAppointmentController {
    private final AppointmentService service;
    private final AppointmentRepository appointments;
    private final TreatmentRepository treatments;
    private final FollowUpRepository followUps;
    private final AuditLogService auditLogService;

    public DoctorAppointmentController(AppointmentService service,
                                       AppointmentRepository appointments,
                                       TreatmentRepository treatments,
                                       FollowUpRepository followUps,
                                       AuditLogService auditLogService) {
        this.service = service;
        this.appointments = appointments;
        this.treatments = treatments;
        this.followUps = followUps;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    public List<AppointmentResponse> mine(Authentication authentication) {
        return service.findForDoctor(authentication.getName());
    }

    @GetMapping("/{id}")
    public AppointmentResponse one(@PathVariable String id, Authentication authentication) {
        return service.findForDoctor(authentication.getName()).stream()
                .filter(a -> a.appointmentId().equals(id))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));
    }

    @PatchMapping("/{id}/status")
    public AppointmentResponse status(@PathVariable String id,
                                      @Valid @RequestBody AppointmentStatusRequest request,
                                      Authentication authentication) {
        AppointmentResponse updated = service.changeStatusForDoctor(id, request.status(), authentication.getName());
        auditLogService.log(authentication.getName(), "DOCTOR", "UPDATE_STATUS", "APPOINTMENT",
                updated.appointmentId(), "Updated appointment status to " + updated.status());
        return updated;
    }

    @PostMapping("/{id}/complete-consultation")
    @Transactional
    public Map<String, Object> completeConsultation(@PathVariable String id,
                                                    @RequestBody CompleteConsultationRequest request,
                                                    Authentication authentication) {
        Appointment appointment = appointments.findByAppointmentId(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Appointment not found"));

        if (!appointment.getDoctor().getEmail().equalsIgnoreCase(authentication.getName())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only complete your own appointments.");
        }
        if (appointment.getStatus() == AppointmentStatus.CANCELLED || appointment.getStatus() == AppointmentStatus.NO_SHOW) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cancelled or no-show appointments cannot be completed.");
        }
        if (appointment.getStatus() == AppointmentStatus.COMPLETED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This consultation is already completed.");
        }

        String treatmentId = null;
        if (request.addTreatment()) {
            if (request.procedureName() == null || request.procedureName().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please enter the treatment procedure name.");
            }
            if (request.amount() == null || request.amount().compareTo(BigDecimal.ZERO) < 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please enter a valid non-negative treatment amount.");
            }
            treatmentId = "TRT" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            TreatmentStatus trtStatus = request.treatmentStatus() != null ? request.treatmentStatus() : TreatmentStatus.COMPLETED;
            treatments.save(new Treatment(
                    treatmentId,
                    appointment.getPatient(),
                    appointment.getDoctor(),
                    LocalDate.now(),
                    request.procedureName().trim(),
                    clean(request.toothNumber()),
                    clean(request.diagnosis()),
                    clean(request.treatmentNotes()),
                    request.amount(),
                    trtStatus
            ));
            auditLogService.log(authentication.getName(), "DOCTOR", "CREATE", "TREATMENT",
                    treatmentId, "Recorded treatment during consultation " + appointment.getAppointmentId());
        }

        String followUpId = null;
        if (request.scheduleFollowUp()) {
            if (request.followUpDate() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please select a follow-up date.");
            }
            if (request.followUpDate().isBefore(LocalDate.now())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Follow-up date cannot be in the past.");
            }
            if (request.followUpReason() == null || request.followUpReason().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Please enter a reason for the follow-up visit.");
            }
            followUpId = "FUP-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
            followUps.save(new FollowUp(
                    followUpId,
                    appointment.getPatient(),
                    appointment.getDoctor(),
                    request.followUpDate(),
                    request.followUpReason().trim(),
                    clean(request.followUpNotes()),
                    FollowUpStatus.SCHEDULED
            ));
            auditLogService.log(authentication.getName(), "DOCTOR", "CREATE", "FOLLOW_UP",
                    followUpId, "Scheduled follow-up during consultation " + appointment.getAppointmentId());
        }

        appointment.changeStatus(AppointmentStatus.COMPLETED);
        appointments.save(appointment);
        auditLogService.log(authentication.getName(), "DOCTOR", "COMPLETE", "APPOINTMENT",
                appointment.getAppointmentId(), "Completed consultation for patient " + appointment.getPatient().getPatientId());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("appointment", AppointmentResponse.from(appointment));
        result.put("treatmentId", treatmentId);
        result.put("followUpId", followUpId);
        result.put("message", "Consultation completed successfully. Reception can now proceed with billing.");
        return result;
    }

    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    public record CompleteConsultationRequest(
            boolean addTreatment,
            String procedureName,
            String toothNumber,
            String diagnosis,
            String treatmentNotes,
            BigDecimal amount,
            TreatmentStatus treatmentStatus,
            boolean scheduleFollowUp,
            LocalDate followUpDate,
            String followUpReason,
            String followUpNotes
    ) {}
}
