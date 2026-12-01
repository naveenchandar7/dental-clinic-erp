package com.clinic.backend.patient;

import com.clinic.backend.patient.dto.PatientResponse;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/doctor/patients")
public class DoctorPatientController {
    private final PatientService patientService;
    public DoctorPatientController(PatientService patientService) { this.patientService = patientService; }

    @GetMapping
    public List<PatientResponse> getPatients() { return patientService.findAll(); }

    @GetMapping("/{patientId}")
    public PatientResponse getPatient(@PathVariable String patientId) {
        return patientService.findByPatientId(patientId);
    }
}
