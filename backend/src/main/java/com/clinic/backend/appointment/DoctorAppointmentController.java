package com.clinic.backend.appointment;

import com.clinic.backend.appointment.dto.AppointmentResponse;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/doctor/appointments")
public class DoctorAppointmentController {
    private final AppointmentService service;
    public DoctorAppointmentController(AppointmentService service) { this.service = service; }
    @GetMapping public List<AppointmentResponse> mine(Authentication authentication) {
        return service.findForDoctor(authentication.getName());
    }
    @GetMapping("/{id}") public AppointmentResponse one(@PathVariable String id, Authentication authentication) {
        return service.findForDoctor(authentication.getName()).stream()
            .filter(a -> a.appointmentId().equals(id)).findFirst()
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                org.springframework.http.HttpStatus.NOT_FOUND, "Appointment not found"));
    }
}
