package com.clinic.backend.patient;

import com.clinic.backend.patient.dto.PatientHistoryResponse;
import com.clinic.backend.patient.dto.PatientResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@RestController
@RequestMapping("/api/doctor/patients")
public class DoctorPatientController {
    private final PatientService patientService;
    public DoctorPatientController(PatientService patientService) { this.patientService = patientService; }

    @GetMapping
    public List<PatientResponse> getPatients(Authentication authentication) {
        return patientService.findForDoctor(authentication.getName());
    }

    @GetMapping("/{patientId}")
    public PatientResponse getPatient(@PathVariable String patientId, Authentication authentication) {
        if (!patientService.isAssignedToDoctor(patientId, authentication.getName())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only view patients who have an appointment or treatment with you.");
        }
        return patientService.findByPatientId(patientId);
    }

    @GetMapping("/{patientId}/history")
    public PatientHistoryResponse getPatientHistory(@PathVariable String patientId, Authentication authentication) {
        if (!patientService.isAssignedToDoctor(patientId, authentication.getName())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "You can only view history for patients assigned to you.");
        }
        return patientService.getHistory(patientId, true);
    }
}
