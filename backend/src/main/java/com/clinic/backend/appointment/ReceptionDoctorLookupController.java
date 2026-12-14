package com.clinic.backend.appointment;

import com.clinic.backend.doctor.DoctorRepository;
import com.clinic.backend.doctor.dto.DoctorResponse;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import java.util.List;

@RestController
@RequestMapping("/api/reception/doctors")
public class ReceptionDoctorLookupController {
    private final DoctorRepository doctors;
    public ReceptionDoctorLookupController(DoctorRepository doctors) { this.doctors = doctors; }
    @GetMapping
    public List<DoctorResponse> activeDoctors() {
        return doctors.findAllByOrderByIdAsc().stream()
            .filter(d -> "Active".equalsIgnoreCase(d.getStatus()))
            .map(DoctorResponse::from).toList();
    }
}
