package com.clinic.backend.billing;

import com.clinic.backend.patient.Patient;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "bills", indexes = {
    @Index(name = "idx_bill_patient_date", columnList = "patient_id,bill_date"),
    @Index(name = "idx_bill_status", columnList = "status")
})
public class Bill {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String billNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "patient_id", nullable = false)
    private Patient patient;

    @Column(name = "bill_date", nullable = false)
    private LocalDate billDate;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal subtotal = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal discount = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal tax = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal paidAmount = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private BillStatus status = BillStatus.UNPAID;

    @Column(length = 1000)
    private String notes;

    @OneToMany(mappedBy = "bill", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<BillItem> items = new ArrayList<>();

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private LocalDateTime updatedAt;

    protected Bill() {}

    public Bill(String billNumber, Patient patient, LocalDate billDate,
                BigDecimal subtotal, BigDecimal discount, BigDecimal tax,
                BigDecimal totalAmount, String notes) {
        this.billNumber = billNumber;
        this.patient = patient;
        this.billDate = billDate;
        this.subtotal = subtotal;
        this.discount = discount;
        this.tax = tax;
        this.totalAmount = totalAmount;
        this.paidAmount = BigDecimal.ZERO;
        this.status = BillStatus.UNPAID;
        this.notes = notes;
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

    public void addItem(BillItem item) {
        items.add(item);
        item.setBill(this);
    }

    public void clearItems() {
        items.clear();
    }

    public void updateDetails(LocalDate billDate, BigDecimal subtotal, BigDecimal discount,
                              BigDecimal tax, BigDecimal totalAmount, String notes) {
        this.billDate = billDate;
        this.subtotal = subtotal;
        this.discount = discount;
        this.tax = tax;
        this.totalAmount = totalAmount;
        this.notes = notes;
    }

    public void applyPaymentTotal(BigDecimal newPaidAmount) {
        this.paidAmount = newPaidAmount;
        if (this.status == BillStatus.CANCELLED) {
            return;
        }
        if (newPaidAmount.compareTo(BigDecimal.ZERO) <= 0) {
            this.status = BillStatus.UNPAID;
        } else if (newPaidAmount.compareTo(this.totalAmount) >= 0) {
            this.status = BillStatus.PAID;
        } else {
            this.status = BillStatus.PARTIALLY_PAID;
        }
    }

    public void cancel() {
        this.status = BillStatus.CANCELLED;
    }

    public BigDecimal getBalance() {
        BigDecimal bal = totalAmount.subtract(paidAmount);
        return bal.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : bal;
    }

    public Long getId() { return id; }
    public String getBillNumber() { return billNumber; }
    public Patient getPatient() { return patient; }
    public LocalDate getBillDate() { return billDate; }
    public BigDecimal getSubtotal() { return subtotal; }
    public BigDecimal getDiscount() { return discount; }
    public BigDecimal getTax() { return tax; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public BigDecimal getPaidAmount() { return paidAmount; }
    public BillStatus getStatus() { return status; }
    public String getNotes() { return notes; }
    public List<BillItem> getItems() { return items; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
