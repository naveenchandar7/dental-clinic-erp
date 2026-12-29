package com.clinic.backend.treatment;

import com.clinic.backend.doctor.Doctor;
import com.clinic.backend.patient.Patient;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "treatments", indexes = {
    @Index(name = "idx_treatment_patient_date", columnList = "patient_id,treatment_date"),
    @Index(name = "idx_treatment_doctor_date", columnList = "doctor_id,treatment_date")
})
public class Treatment {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 24)
    private String treatmentId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "doctor_id", nullable = false)
    private Doctor doctor;

    @Column(name = "treatment_date", nullable = false)
    private LocalDate treatmentDate;

    @Column(nullable = false, length = 120)
    private String procedureName;

    @Column(length = 150)
    private String toothNumber;

    @Column(length = 500)
    private String diagnosis;

    @Column(length = 2000)
    private String notes;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TreatmentStatus status = TreatmentStatus.PLANNED;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;
    @Column(nullable = false)
    private LocalDateTime updatedAt;

    protected Treatment() { }

    public Treatment(String treatmentId, Patient patient, Doctor doctor, LocalDate treatmentDate,
                     String procedureName, String toothNumber, String diagnosis, String notes,
                     BigDecimal amount, TreatmentStatus status) {
        this.treatmentId = treatmentId;
        this.patient = patient;
        this.doctor = doctor;
        update(treatmentDate, procedureName, toothNumber, diagnosis, notes, amount, status);
    }

    @PrePersist void onCreate() { createdAt = LocalDateTime.now(); updatedAt = createdAt; }
    @PreUpdate void onUpdate() { updatedAt = LocalDateTime.now(); }

    public String getTreatmentId() { return treatmentId; }
    public Patient getPatient() { return patient; }
    public Doctor getDoctor() { return doctor; }
    public LocalDate getTreatmentDate() { return treatmentDate; }
    public String getProcedureName() { return procedureName; }
    public String getToothNumber() { return toothNumber; }
    public String getDiagnosis() { return diagnosis; }
    public String getNotes() { return notes; }
    public BigDecimal getAmount() { return amount; }
    public TreatmentStatus getStatus() { return status; }

    public void update(LocalDate treatmentDate, String procedureName, String toothNumber,
                       String diagnosis, String notes, BigDecimal amount, TreatmentStatus status) {
        this.treatmentDate = treatmentDate;
        this.procedureName = procedureName;
        this.toothNumber = toothNumber;
        this.diagnosis = diagnosis;
        this.notes = notes;
        this.amount = amount;
        this.status = status;
    }
}
