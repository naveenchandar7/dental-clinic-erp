package com.clinic.backend.treatment.dto;

import com.clinic.backend.treatment.Treatment;
import com.clinic.backend.treatment.TreatmentStatus;
import java.math.BigDecimal;
import java.time.LocalDate;

public record TreatmentResponse(String treatmentId, String patientId, String patientName,
                                String doctorId, String doctorName, LocalDate treatmentDate,
                                String procedureName, String toothNumber, String diagnosis,
                                String notes, BigDecimal amount, TreatmentStatus status) {
    public static TreatmentResponse from(Treatment treatment) {
        return new TreatmentResponse(treatment.getTreatmentId(), treatment.getPatient().getPatientId(),
            treatment.getPatient().getFullName(), treatment.getDoctor().getDoctorId(),
            treatment.getDoctor().getFullName(), treatment.getTreatmentDate(), treatment.getProcedureName(),
            treatment.getToothNumber(), treatment.getDiagnosis(), treatment.getNotes(), treatment.getAmount(),
            treatment.getStatus());
    }
}
