package com.clinic.backend.patient;

import org.springframework.boot.CommandLineRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Drops the legacy unique phone constraint/index on patients so family members
 * (e.g. children and elderly patients) can share a contact number.
 */
@Component
public class PatientPhoneConstraintFixer implements CommandLineRunner {
    private final JdbcTemplate jdbcTemplate;

    public PatientPhoneConstraintFixer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) {
        try {
            jdbcTemplate.execute("ALTER TABLE patients DROP INDEX uk_patient_phone");
        } catch (Exception ignored) {
            // Index may not exist or database is PostgreSQL
        }
        try {
            jdbcTemplate.execute("ALTER TABLE patients DROP CONSTRAINT IF EXISTS uk_patient_phone");
        } catch (Exception ignored) {
            // Ignore if not applicable
        }
    }
}
