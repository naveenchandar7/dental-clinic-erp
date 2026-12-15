package com.clinic.backend.treatment;

import com.clinic.backend.treatment.dto.*;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/admin/treatments")
public class AdminTreatmentController {
    private final TreatmentService service;
    public AdminTreatmentController(TreatmentService service) { this.service = service; }
    @GetMapping public List<TreatmentResponse> all() { return service.findAll(); }
    @PostMapping public TreatmentResponse create(@Valid @RequestBody TreatmentRequest request) { return service.create(request, null, true); }
    @PutMapping("/{id}") public TreatmentResponse update(@PathVariable String id, @Valid @RequestBody TreatmentRequest request) { return service.update(id, request, null, true); }
}
