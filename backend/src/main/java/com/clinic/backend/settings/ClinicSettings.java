package com.clinic.backend.settings;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "clinic_settings")
public class ClinicSettings {
    @Id
    private Long id = 1L;

    @Column(nullable = false, length = 150)
    private String clinicName = "DentalCare Clinic";

    @Column(length = 255)
    private String tagline = "Comprehensive Dental & Oral Care";

    @Column(length = 30)
    private String phone = "";

    @Column(length = 254)
    private String email = "";

    @Column(length = 500)
    private String address = "";

    @Column(nullable = false, length = 10)
    private String currencyCode = "INR";

    @Column(nullable = false, length = 10)
    private String currencySymbol = "₹";

    @Column(nullable = false, precision = 5, scale = 2)
    private BigDecimal defaultTaxRate = BigDecimal.ZERO;

    @Column(nullable = false)
    private int appointmentSlotMinutes = 30;

    @Column(nullable = false)
    private LocalDateTime updatedAt = LocalDateTime.now();

    public ClinicSettings() {}

    @PrePersist
    @PreUpdate
    protected void onSave() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getClinicName() { return clinicName; }
    public void setClinicName(String clinicName) { this.clinicName = clinicName; }
    public String getTagline() { return tagline; }
    public void setTagline(String tagline) { this.tagline = tagline; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getCurrencyCode() { return currencyCode; }
    public void setCurrencyCode(String currencyCode) { this.currencyCode = currencyCode; }
    public String getCurrencySymbol() { return currencySymbol; }
    public void setCurrencySymbol(String currencySymbol) { this.currencySymbol = currencySymbol; }
    public BigDecimal getDefaultTaxRate() { return defaultTaxRate; }
    public void setDefaultTaxRate(BigDecimal defaultTaxRate) { this.defaultTaxRate = defaultTaxRate; }
    public int getAppointmentSlotMinutes() { return appointmentSlotMinutes; }
    public void setAppointmentSlotMinutes(int appointmentSlotMinutes) { this.appointmentSlotMinutes = appointmentSlotMinutes; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
