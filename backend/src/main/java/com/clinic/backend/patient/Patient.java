package com.clinic.backend.patient;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "patients", uniqueConstraints = {
        @UniqueConstraint(name = "uk_patient_phone", columnNames = "phone")
})
public class Patient {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String patientId;

    @Column(nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false)
    private LocalDate dateOfBirth;

    @Column(nullable = false, length = 20)
    private String gender;

    @Column(nullable = false, unique = true, length = 20)
    private String phone;

    @Column(length = 254)
    private String email;

    @Column(length = 500)
    private String address;

    @Column(length = 10)
    private String bloodGroup;

    @Column(length = 1000)
    private String allergies;

    @Column(length = 1500)
    private String medicalConditions;

    @Column(nullable = false, length = 20)
    private String status = "Active";

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    protected Patient() {}

    public Patient(String patientId, String fullName, LocalDate dateOfBirth, String gender,
                   String phone, String email, String address, String bloodGroup,
                   String allergies, String medicalConditions) {
        this.patientId = patientId;
        updateDetails(fullName, dateOfBirth, gender, phone, email, address, bloodGroup, allergies, medicalConditions);
        this.status = "Active";
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = createdAt;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getPatientId() { return patientId; }
    public String getFullName() { return fullName; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public String getGender() { return gender; }
    public String getPhone() { return phone; }
    public String getEmail() { return email; }
    public String getAddress() { return address; }
    public String getBloodGroup() { return bloodGroup; }
    public String getAllergies() { return allergies; }
    public String getMedicalConditions() { return medicalConditions; }
    public String getStatus() { return status; }

    public void updateDetails(String fullName, LocalDate dateOfBirth, String gender,
                              String phone, String email, String address, String bloodGroup,
                              String allergies, String medicalConditions) {
        this.fullName = fullName;
        this.dateOfBirth = dateOfBirth;
        this.gender = gender;
        this.phone = phone;
        this.email = email;
        this.address = address;
        this.bloodGroup = bloodGroup;
        this.allergies = allergies;
        this.medicalConditions = medicalConditions;
    }
}
