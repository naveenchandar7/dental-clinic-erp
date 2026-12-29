package com.clinic.backend.patient.dto;

import com.clinic.backend.appointment.dto.AppointmentResponse;
import com.clinic.backend.followup.FollowUp;
import com.clinic.backend.followup.FollowUpStatus;
import com.clinic.backend.treatment.dto.TreatmentResponse;

import java.time.LocalDate;
import java.util.List;

public record PatientHistoryResponse(
        PatientResponse patient,
        List<AppointmentResponse> appointments,
        List<TreatmentResponse> treatments,
        List<FollowUpItem> followUps
) {
    public record FollowUpItem(
            String followUpId,
            LocalDate followUpDate,
            String doctorId,
            String doctorName,
            String reason,
            String notes,
            FollowUpStatus status
    ) {
        public static FollowUpItem from(FollowUp f) {
            return new FollowUpItem(
                    f.getFollowUpId(),
                    f.getFollowUpDate(),
                    f.getDoctor().getDoctorId(),
                    f.getDoctor().getFullName(),
                    f.getReason(),
                    f.getNotes(),
                    f.getStatus()
            );
        }
    }
}
