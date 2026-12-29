package com.clinic.backend.patient;

import com.clinic.backend.patient.dto.PatientRequest;
import com.clinic.backend.patient.dto.PatientPersonalRequest;
import com.clinic.backend.patient.dto.PatientResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/reception/patients")
public class ReceptionPatientController {
    private final PatientService patientService;
    public ReceptionPatientController(PatientService patientService) { this.patientService = patientService; }

    @GetMapping
    public List<PatientResponse> getPatients() { return patientService.findAll(); }

    @GetMapping("/{patientId}")
    public PatientResponse getPatient(@PathVariable String patientId) {
        return patientService.findByPatientId(patientId);
    }

    @GetMapping("/{patientId}/history")
    public com.clinic.backend.patient.dto.PatientHistoryResponse getPatientHistory(@PathVariable String patientId) {
        return patientService.getHistory(patientId, false);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PatientResponse createPatient(@Valid @RequestBody PatientRequest request) {
        return patientService.create(request);
    }

    @PutMapping("/{patientId}")
    public PatientResponse updatePatient(@PathVariable String patientId,
                                         @Valid @RequestBody PatientPersonalRequest request) {
        return patientService.updatePersonalDetails(patientId, request);
    }
}
