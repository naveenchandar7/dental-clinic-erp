package com.clinic.backend.followup;

import com.clinic.backend.doctor.Doctor;
import com.clinic.backend.patient.Patient;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "follow_ups", indexes = {
    @Index(name = "idx_followup_doctor_date", columnList = "doctor_id,follow_up_date"),
    @Index(name = "idx_followup_patient", columnList = "patient_id")
})
public class FollowUp {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String followUpId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "doctor_id", nullable = false)
    private Doctor doctor;

    @Column(name = "follow_up_date", nullable = false)
    private LocalDate followUpDate;

    @Column(nullable = false, length = 255)
    private String reason;

    @Column(length = 1500)
    private String notes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private FollowUpStatus status = FollowUpStatus.SCHEDULED;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    protected FollowUp() {}

    public FollowUp(String followUpId, Patient patient, Doctor doctor, LocalDate followUpDate,
                    String reason, String notes, FollowUpStatus status) {
        this.followUpId = followUpId;
        this.patient = patient;
        this.doctor = doctor;
        this.followUpDate = followUpDate;
        this.reason = reason;
        this.notes = notes;
        this.status = status != null ? status : FollowUpStatus.SCHEDULED;
    }

    public void update(LocalDate followUpDate, String reason, String notes, FollowUpStatus status) {
        this.followUpDate = followUpDate;
        this.reason = reason;
        this.notes = notes;
        if (status != null) {
            this.status = status;
        }
    }

    @PrePersist
    protected void onCreate() { createdAt = LocalDateTime.now(); updatedAt = createdAt; }

    @PreUpdate
    protected void onUpdate() { updatedAt = LocalDateTime.now(); }

    public Long getId() { return id; }
    public String getFollowUpId() { return followUpId; }
    public Patient getPatient() { return patient; }
    public Doctor getDoctor() { return doctor; }
    public LocalDate getFollowUpDate() { return followUpDate; }
    public String getReason() { return reason; }
    public String getNotes() { return notes; }
    public FollowUpStatus getStatus() { return status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
