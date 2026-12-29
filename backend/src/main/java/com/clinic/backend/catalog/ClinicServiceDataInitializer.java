package com.clinic.backend.catalog;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import java.math.BigDecimal;
import java.util.List;

@Component
public class ClinicServiceDataInitializer implements CommandLineRunner {
    private final ClinicServiceRepository repository;

    public ClinicServiceDataInitializer(ClinicServiceRepository repository) {
        this.repository = repository;
    }

    @Override
    public void run(String... args) {
        if (repository.count() > 0) {
            return;
        }
        repository.saveAll(List.of(
            new ClinicService("SRV-CON", "Consultation Fee", "Consultation", new BigDecimal("300.00"), true),
            new ClinicService("SRV-SCL", "Scaling / Cleaning", "Preventive", new BigDecimal("1000.00"), true),
            new ClinicService("SRV-FIL", "Tooth Filling", "Restorative", new BigDecimal("1200.00"), true),
            new ClinicService("SRV-EXT", "Extraction", "Restorative", new BigDecimal("800.00"), true),
            new ClinicService("SRV-RCT", "Root Canal (RCT)", "Endodontics", new BigDecimal("4500.00"), true),
            new ClinicService("SRV-CRN", "Crown / Cap", "Prosthodontics", new BigDecimal("5000.00"), true),
            new ClinicService("SRV-ORT", "Dental Braces / Clip", "Orthodontics", new BigDecimal("25000.00"), true),
            new ClinicService("SRV-XRY", "Dental X-Ray", "Diagnostics", new BigDecimal("400.00"), true)
        ));
    }
}
