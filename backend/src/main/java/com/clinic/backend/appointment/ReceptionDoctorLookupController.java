package com.clinic.backend.appointment;

import com.clinic.backend.appointment.dto.ReceptionDoctorLookupResponse;
import com.clinic.backend.doctor.DoctorService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/reception/doctors")
public class ReceptionDoctorLookupController {
    private final DoctorService doctorService;

    public ReceptionDoctorLookupController(DoctorService doctorService) {
        this.doctorService = doctorService;
    }

    @GetMapping
    public List<ReceptionDoctorLookupResponse> getActiveDoctors() {
        return doctorService.findAll().stream()
                .filter(doctor -> "Active".equalsIgnoreCase(doctor.status()))
                .map(doctor -> new ReceptionDoctorLookupResponse(
                        doctor.doctorId(),
                        doctor.fullName(),
                        doctor.specialization(),
                        doctor.status()
                ))
                .toList();
    }
}
