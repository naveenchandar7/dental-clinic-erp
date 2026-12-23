package com.clinic.backend.appointment;

import com.clinic.backend.appointment.dto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reception/appointments")
public class ReceptionAppointmentController {
    private final AppointmentService service;

    public ReceptionAppointmentController(AppointmentService service) {
        this.service = service;
    }

    @GetMapping
    public List<AppointmentResponse> all() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public AppointmentResponse one(@PathVariable String id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AppointmentResponse create(@Valid @RequestBody AppointmentRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public AppointmentResponse update(@PathVariable String id, @Valid @RequestBody AppointmentRequest request) {
        return service.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public AppointmentResponse status(@PathVariable String id, @Valid @RequestBody AppointmentStatusRequest request) {
        return service.changeStatus(id, request.status());
    }
}
