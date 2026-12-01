package com.clinic.backend.doctor;

import com.clinic.backend.user.User;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "doctors", uniqueConstraints = {
        @UniqueConstraint(name = "uk_doctor_registration_number", columnNames = "registration_number")
})
public class Doctor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 20)
    private String doctorId;

    @Column(nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, unique = true, length = 254)
    private String email;

    @Column(nullable = false, length = 20)
    private String phone;

    @Column(nullable = false, length = 100)
    private String qualification;

    @Column(nullable = false, length = 100)
    private String specialization;

    @Column(nullable = false)
    private int experience;

    @Column(name = "registration_number", nullable = false, length = 30, unique = true)
    private String registrationNumber;

    @Column(nullable = false)
    private LocalDate joiningDate;

    @Column(nullable = false, length = 20)
    private String status = "Active";

    @OneToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    protected Doctor() {}

    public Doctor(String doctorId, String fullName, String email, String phone,
                  String qualification, String specialization, int experience,
                  String registrationNumber, LocalDate joiningDate, User user) {
        this.doctorId = doctorId;
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.qualification = qualification;
        this.specialization = specialization;
        this.experience = experience;
        this.registrationNumber = registrationNumber;
        this.joiningDate = joiningDate;
        this.user = user;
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
    public String getDoctorId() { return doctorId; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public String getQualification() { return qualification; }
    public String getSpecialization() { return specialization; }
    public int getExperience() { return experience; }
    public String getRegistrationNumber() { return registrationNumber; }
    public LocalDate getJoiningDate() { return joiningDate; }
    public String getStatus() { return status; }
    public User getUser() { return user; }

    public void updateProfile(String fullName, String phone, String qualification,
                              String specialization, int experience,
                              String registrationNumber, LocalDate joiningDate) {
        this.fullName = fullName;
        this.user.setFullName(fullName);
        this.phone = phone;
        this.qualification = qualification;
        this.specialization = specialization;
        this.experience = experience;
        this.registrationNumber = registrationNumber;
        this.joiningDate = joiningDate;
    }

    public void setActive(boolean active) {
        this.status = active ? "Active" : "Inactive";
        this.user.setActive(active);
    }
}
