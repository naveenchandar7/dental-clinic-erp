package com.clinic.backend.patient.dto;

import com.clinic.backend.patient.Patient;
import java.time.LocalDate;

public record PatientResponse(
        String patientId,
        String fullName,
        LocalDate dateOfBirth,
        String gender,
        String phone,
        String email,
        String address,
        String bloodGroup,
        String allergies,
        String medicalConditions,
        String status
) {
    public static PatientResponse from(Patient patient) {
        return new PatientResponse(
                patient.getPatientId(), patient.getFullName(), patient.getDateOfBirth(),
                patient.getGender(), patient.getPhone(), patient.getEmail(), patient.getAddress(),
                patient.getBloodGroup(), patient.getAllergies(), patient.getMedicalConditions(),
                patient.getStatus()
        );
    }
}
