package com.clinic.backend.settings;

import com.clinic.backend.audit.AuditLogService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@RestController
public class ClinicSettingsController {
    private final ClinicSettingsRepository repository;
    private final AuditLogService auditLogService;

    public ClinicSettingsController(ClinicSettingsRepository repository, AuditLogService auditLogService) {
        this.repository = repository;
        this.auditLogService = auditLogService;
    }

    @GetMapping({"/api/admin/settings", "/api/billing/settings"})
    @Transactional
    public SettingsDto getSettings() {
        ClinicSettings settings = repository.findById(1L).orElseGet(() -> repository.save(new ClinicSettings()));
        return SettingsDto.from(settings);
    }

    @PutMapping("/api/admin/settings")
    @Transactional
    public SettingsDto updateSettings(@Valid @RequestBody SettingsRequest request, Authentication authentication) {
        ClinicSettings settings = repository.findById(1L).orElseGet(ClinicSettings::new);
        settings.setClinicName(request.clinicName().trim());
        settings.setTagline(request.tagline() != null ? request.tagline().trim() : "");
        settings.setPhone(request.phone() != null ? request.phone().trim() : "");
        settings.setEmail(request.email() != null ? request.email().trim() : "");
        settings.setAddress(request.address() != null ? request.address().trim() : "");
        settings.setCurrencyCode(request.currencyCode().trim().toUpperCase());
        settings.setCurrencySymbol(request.currencySymbol().trim());
        settings.setDefaultTaxRate(request.defaultTaxRate());
        settings.setAppointmentSlotMinutes(request.appointmentSlotMinutes());
        ClinicSettings saved = repository.save(settings);

        auditLogService.log(authentication.getName(), "ADMIN", "UPDATE", "SETTINGS",
            "CLINIC_SETTINGS", "Updated clinic settings for " + saved.getClinicName());

        return SettingsDto.from(saved);
    }

    public record SettingsRequest(
        @NotBlank(message = "Clinic name is required") @Size(max = 150) String clinicName,
        @Size(max = 255) String tagline,
        @Size(max = 30) String phone,
        @Email(message = "Invalid email format") @Size(max = 254) String email,
        @Size(max = 500) String address,
        @NotBlank(message = "Currency code is required") @Size(max = 10) String currencyCode,
        @NotBlank(message = "Currency symbol is required") @Size(max = 10) String currencySymbol,
        @NotNull @DecimalMin("0.00") @DecimalMax("100.00") BigDecimal defaultTaxRate,
        @Min(10) @Max(120) int appointmentSlotMinutes
    ) {}

    public record SettingsDto(
        String clinicName,
        String tagline,
        String phone,
        String email,
        String address,
        String currencyCode,
        String currencySymbol,
        BigDecimal defaultTaxRate,
        int appointmentSlotMinutes,
        LocalDateTime updatedAt
    ) {
        public static SettingsDto from(ClinicSettings s) {
            return new SettingsDto(s.getClinicName(), s.getTagline(), s.getPhone(), s.getEmail(),
                s.getAddress(), s.getCurrencyCode(), s.getCurrencySymbol(), s.getDefaultTaxRate(),
                s.getAppointmentSlotMinutes(), s.getUpdatedAt());
        }
    }
}
