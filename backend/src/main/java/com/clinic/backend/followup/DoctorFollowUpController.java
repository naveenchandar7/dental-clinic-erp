package com.clinic.backend.followup;

import com.clinic.backend.audit.AuditLogService;
import com.clinic.backend.doctor.Doctor;
import com.clinic.backend.doctor.DoctorRepository;
import com.clinic.backend.patient.Patient;
import com.clinic.backend.patient.PatientRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/doctor/follow-ups")
public class DoctorFollowUpController {
    private final FollowUpRepository followUps;
    private final PatientRepository patients;
    private final DoctorRepository doctors;
    private final AuditLogService auditLogService;

    public DoctorFollowUpController(FollowUpRepository followUps, PatientRepository patients,
                                    DoctorRepository doctors, AuditLogService auditLogService) {
        this.followUps = followUps;
        this.patients = patients;
        this.doctors = doctors;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<FollowUpResponse> listMine(Authentication authentication) {
        return followUps.findByDoctor_EmailIgnoreCaseOrderByFollowUpDateAscIdDesc(authentication.getName())
            .stream()
            .map(FollowUpResponse::from)
            .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public FollowUpResponse create(@Valid @RequestBody FollowUpRequest request, Authentication authentication) {
        Doctor doctor = doctors.findByEmailIgnoreCase(authentication.getName())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor profile not found"));
        Patient patient = patients.findByPatientId(request.patientId().trim())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));
        if (!"Active".equalsIgnoreCase(patient.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Patient is inactive");
        }

        String id = "FUP-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        FollowUp saved = followUps.save(new FollowUp(
            id,
            patient,
            doctor,
            request.followUpDate(),
            request.reason().trim(),
            request.notes() != null ? request.notes().trim() : null,
            request.status() != null ? request.status() : FollowUpStatus.SCHEDULED
        ));

        auditLogService.log(authentication.getName(), "DOCTOR", "CREATE", "FOLLOW_UP",
            saved.getFollowUpId(), "Scheduled follow-up for patient " + patient.getPatientId());

        return FollowUpResponse.from(saved);
    }

    @PutMapping("/{followUpId}")
    @Transactional
    public FollowUpResponse update(@PathVariable String followUpId, @Valid @RequestBody FollowUpRequest request,
                                   Authentication authentication) {
        FollowUp followUp = followUps.findByFollowUpId(followUpId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Follow-up record not found"));

        if (!followUp.getDoctor().getEmail().equalsIgnoreCase(authentication.getName())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only update your own follow-up records");
        }
        if (!followUp.getPatient().getPatientId().equals(request.patientId().trim())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Patient cannot be changed after follow-up creation");
        }

        followUp.update(
            request.followUpDate(),
            request.reason().trim(),
            request.notes() != null ? request.notes().trim() : null,
            request.status()
        );
        FollowUp saved = followUps.save(followUp);

        auditLogService.log(authentication.getName(), "DOCTOR", "UPDATE", "FOLLOW_UP",
            saved.getFollowUpId(), "Updated follow-up status=" + saved.getStatus());

        return FollowUpResponse.from(saved);
    }

    public record FollowUpRequest(
        @NotBlank(message = "Patient is required") String patientId,
        @NotNull(message = "Follow-up date is required") LocalDate followUpDate,
        @NotBlank(message = "Reason is required") @Size(max = 255) String reason,
        @Size(max = 1500) String notes,
        FollowUpStatus status
    ) {}

    public record FollowUpResponse(
        String followUpId,
        String patientId,
        String patientName,
        String patientPhone,
        String doctorId,
        String doctorName,
        LocalDate followUpDate,
        String reason,
        String notes,
        FollowUpStatus status,
        boolean overdue
    ) {
        public static FollowUpResponse from(FollowUp f) {
            boolean isOverdue = f.getStatus() == FollowUpStatus.SCHEDULED
                && f.getFollowUpDate().isBefore(LocalDate.now());
            return new FollowUpResponse(
                f.getFollowUpId(),
                f.getPatient().getPatientId(),
                f.getPatient().getFullName(),
                f.getPatient().getPhone(),
                f.getDoctor().getDoctorId(),
                f.getDoctor().getFullName(),
                f.getFollowUpDate(),
                f.getReason(),
                f.getNotes(),
                f.getStatus(),
                isOverdue
            );
        }
    }
}
