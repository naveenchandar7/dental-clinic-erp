package com.clinic.backend.doctor;

import com.clinic.backend.doctor.dto.CreateDoctorRequest;
import com.clinic.backend.doctor.dto.DoctorResponse;
import com.clinic.backend.doctor.dto.UpdateDoctorRequest;
import com.clinic.backend.user.dto.ResetPasswordRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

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
                                       @Valid @RequestBody UpdateDoctorRequest request,
                                       Authentication authentication) {
        return doctorService.update(doctorId, request, authentication.getName());
    }

    @PatchMapping("/{doctorId}/status")
    public DoctorResponse updateDoctorStatus(@PathVariable String doctorId,
                                             @RequestParam boolean active,
                                             Authentication authentication) {
        return doctorService.updateStatus(doctorId, active, authentication.getName());
    }

    @PatchMapping("/{doctorId}/reset-password")
    public Map<String, String> resetDoctorPassword(@PathVariable String doctorId,
                                                   @Valid @RequestBody ResetPasswordRequest request,
                                                   Authentication authentication) {
        doctorService.resetPassword(doctorId, request.newPassword(), authentication.getName());
        return Map.of("message", "Doctor login password reset successfully.");
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DoctorResponse createDoctor(@Valid @RequestBody CreateDoctorRequest request,
                                       Authentication authentication) {
        return doctorService.create(request, authentication.getName());
    }
}
