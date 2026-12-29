package com.clinic.backend.catalog;

import com.clinic.backend.audit.AuditLogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@RestController
public class ClinicServiceController {
    private final ClinicServiceRepository repository;
    private final AuditLogService auditLogService;

    public ClinicServiceController(ClinicServiceRepository repository, AuditLogService auditLogService) {
        this.repository = repository;
        this.auditLogService = auditLogService;
    }

    @GetMapping("/api/admin/services")
    @Transactional(readOnly = true)
    public List<ServiceResponse> listAll() {
        return repository.findAllByOrderByCategoryAscServiceNameAsc().stream()
            .map(ServiceResponse::from)
            .toList();
    }

    @GetMapping({"/api/billing/services", "/api/doctor/services"})
    @Transactional(readOnly = true)
    public List<ServiceResponse> listActive() {
        return repository.findByActiveTrueOrderByCategoryAscServiceNameAsc().stream()
            .map(ServiceResponse::from)
            .toList();
    }

    @PostMapping("/api/admin/services")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ServiceResponse create(@Valid @RequestBody ServiceRequest request, Authentication authentication) {
        String name = request.serviceName().trim();
        if (repository.existsByServiceNameIgnoreCase(name)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A service with this name already exists.");
        }
        String code = (request.serviceCode() != null && !request.serviceCode().isBlank())
            ? request.serviceCode().trim().toUpperCase(Locale.ROOT)
            : "SRV-" + UUID.randomUUID().toString().substring(0, 5).toUpperCase(Locale.ROOT);

        if (repository.existsByServiceCodeIgnoreCase(code)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This service code is already in use.");
        }

        ClinicService saved = repository.save(new ClinicService(
            code,
            name,
            request.category().trim(),
            request.defaultPrice(),
            request.active() == null || request.active()
        ));

        auditLogService.log(authentication.getName(), "ADMIN", "CREATE", "CLINIC_SERVICE",
            saved.getServiceCode(), "Added service " + saved.getServiceName() + " (₹" + saved.getDefaultPrice() + ")");

        return ServiceResponse.from(saved);
    }

    @PutMapping("/api/admin/services/{id}")
    @Transactional
    public ServiceResponse update(@PathVariable Long id, @Valid @RequestBody ServiceRequest request, Authentication authentication) {
        ClinicService service = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Clinic service not found."));

        String name = request.serviceName().trim();
        if (repository.existsByServiceNameIgnoreCaseAndIdNot(name, id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Another service already uses this name.");
        }

        service.setServiceName(name);
        service.setCategory(request.category().trim());
        service.setDefaultPrice(request.defaultPrice());
        if (request.active() != null) {
            service.setActive(request.active());
        }

        ClinicService saved = repository.save(service);
        auditLogService.log(authentication.getName(), "ADMIN", "UPDATE", "CLINIC_SERVICE",
            saved.getServiceCode(), "Updated service " + saved.getServiceName() + " (₹" + saved.getDefaultPrice() + ")");

        return ServiceResponse.from(saved);
    }

    @PatchMapping("/api/admin/services/{id}/status")
    @Transactional
    public ServiceResponse updateStatus(@PathVariable Long id, @RequestParam boolean active, Authentication authentication) {
        ClinicService service = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Clinic service not found."));
        service.setActive(active);
        ClinicService saved = repository.save(service);

        auditLogService.log(authentication.getName(), "ADMIN", "STATUS_CHANGE", "CLINIC_SERVICE",
            saved.getServiceCode(), "Set active=" + active + " for " + saved.getServiceName());

        return ServiceResponse.from(saved);
    }

    @DeleteMapping("/api/admin/services/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void delete(@PathVariable Long id, Authentication authentication) {
        ClinicService service = repository.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Clinic service not found."));
        repository.delete(service);
        auditLogService.log(authentication.getName(), "ADMIN", "DELETE", "CLINIC_SERVICE",
            service.getServiceCode(), "Deleted service " + service.getServiceName());
    }

    public record ServiceRequest(
        @Size(max = 24, message = "Service code must be 24 characters or fewer") String serviceCode,
        @NotBlank(message = "Service name is required") @Size(max = 120) String serviceName,
        @NotBlank(message = "Category is required") @Size(max = 60) String category,
        @NotNull(message = "Default price is required") @DecimalMin(value = "0.00", message = "Price cannot be negative") BigDecimal defaultPrice,
        Boolean active
    ) {}

    public record ServiceResponse(
        Long id,
        String serviceCode,
        String serviceName,
        String category,
        BigDecimal defaultPrice,
        boolean active
    ) {
        public static ServiceResponse from(ClinicService s) {
            return new ServiceResponse(s.getId(), s.getServiceCode(), s.getServiceName(), s.getCategory(), s.getDefaultPrice(), s.isActive());
        }
    }
}
