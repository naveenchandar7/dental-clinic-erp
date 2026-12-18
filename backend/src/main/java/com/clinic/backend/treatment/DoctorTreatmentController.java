package com.clinic.backend.treatment;

import com.clinic.backend.treatment.dto.*;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/doctor/treatments")
public class DoctorTreatmentController {
    private final TreatmentService service;
    public DoctorTreatmentController(TreatmentService service) { this.service = service; }
    @GetMapping public List<TreatmentResponse> mine(Authentication authentication) { return service.findForDoctor(authentication.getName()); }
    @PostMapping public TreatmentResponse create(@Valid @RequestBody TreatmentRequest request, Authentication authentication) { return service.create(request, authentication.getName(), false); }
    @PutMapping("/{id}") public TreatmentResponse update(@PathVariable String id, @Valid @RequestBody TreatmentRequest request, Authentication authentication) { return service.update(id, request, authentication.getName(), false); }
}
