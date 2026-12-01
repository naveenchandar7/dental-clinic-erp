package com.clinic.backend.doctor;

import com.clinic.backend.doctor.dto.CreateDoctorRequest;
import com.clinic.backend.doctor.dto.DoctorResponse;
import com.clinic.backend.doctor.dto.UpdateDoctorRequest;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PutMapping;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/doctors")
public class DoctorController {

    private final DoctorService doctorService;

    public DoctorController(DoctorService doctorService) {
        this.doctorService = doctorService;
    }

    @GetMapping
    public List<DoctorResponse> getDoctors() {
        return doctorService.findAll();
    }

    @PutMapping("/{doctorId}")
    public DoctorResponse updateDoctor(@PathVariable String doctorId,
                                       @Valid @RequestBody UpdateDoctorRequest request) {
        return doctorService.update(doctorId, request);
    }

    @PatchMapping("/{doctorId}/status")
    public DoctorResponse updateDoctorStatus(@PathVariable String doctorId,
                                             @RequestParam boolean active) {
        return doctorService.updateStatus(doctorId, active);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DoctorResponse createDoctor(@Valid @RequestBody CreateDoctorRequest request) {
        return doctorService.create(request);
    }
}
