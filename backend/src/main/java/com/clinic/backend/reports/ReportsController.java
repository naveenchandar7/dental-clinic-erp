package com.clinic.backend.reports;

import com.clinic.backend.appointment.Appointment;
import com.clinic.backend.appointment.AppointmentRepository;
import com.clinic.backend.appointment.AppointmentStatus;
import com.clinic.backend.billing.Bill;
import com.clinic.backend.billing.BillRepository;
import com.clinic.backend.billing.BillStatus;
import com.clinic.backend.doctor.DoctorRepository;
import com.clinic.backend.patient.PatientRepository;
import com.clinic.backend.payment.Payment;
import com.clinic.backend.payment.PaymentMethod;
import com.clinic.backend.payment.PaymentRepository;
import com.clinic.backend.treatment.Treatment;
import com.clinic.backend.treatment.TreatmentRepository;
import com.clinic.backend.treatment.TreatmentStatus;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.*;

@RestController
@RequestMapping("/api/admin/reports")
public class ReportsController {
    private final PatientRepository patients;
    private final DoctorRepository doctors;
    private final AppointmentRepository appointments;
    private final TreatmentRepository treatments;
    private final BillRepository bills;
    private final PaymentRepository payments;

    public ReportsController(PatientRepository patients, DoctorRepository doctors,
                             AppointmentRepository appointments, TreatmentRepository treatments,
                             BillRepository bills, PaymentRepository payments) {
        this.patients = patients;
        this.doctors = doctors;
        this.appointments = appointments;
        this.treatments = treatments;
        this.bills = bills;
        this.payments = payments;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public Map<String, Object> getReports(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate) {

        var allPatients = patients.findAll();
        long totalPatients = allPatients.size();
        long activePatients = allPatients.stream().filter(p -> "Active".equalsIgnoreCase(p.getStatus())).count();

        var allDoctors = doctors.findAll();
        long totalDoctors = allDoctors.size();
        long activeDoctors = allDoctors.stream().filter(d -> "Active".equalsIgnoreCase(d.getStatus())).count();

        List<Appointment> filteredAppointments = appointments.findAll().stream()
            .filter(a -> fromDate == null || !a.getAppointmentDate().isBefore(fromDate))
            .filter(a -> toDate == null || !a.getAppointmentDate().isAfter(toDate))
            .toList();

        Map<String, Long> appointmentStats = new LinkedHashMap<>();
        appointmentStats.put("total", (long) filteredAppointments.size());
        appointmentStats.put("scheduled", filteredAppointments.stream().filter(a -> a.getStatus() == AppointmentStatus.SCHEDULED).count());
        appointmentStats.put("noShow", filteredAppointments.stream().filter(a -> a.getStatus() == AppointmentStatus.NO_SHOW).count());
        appointmentStats.put("completed", filteredAppointments.stream().filter(a -> a.getStatus() == AppointmentStatus.COMPLETED).count());
        appointmentStats.put("cancelled", filteredAppointments.stream().filter(a -> a.getStatus() == AppointmentStatus.CANCELLED).count());

        List<Treatment> filteredTreatments = treatments.findAll().stream()
            .filter(t -> fromDate == null || !t.getTreatmentDate().isBefore(fromDate))
            .filter(t -> toDate == null || !t.getTreatmentDate().isAfter(toDate))
            .toList();

        BigDecimal totalTreatmentValue = filteredTreatments.stream()
            .filter(t -> t.getStatus() != TreatmentStatus.CANCELLED)
            .map(Treatment::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, Object> treatmentStats = new LinkedHashMap<>();
        treatmentStats.put("total", filteredTreatments.size());
        treatmentStats.put("planned", filteredTreatments.stream().filter(t -> t.getStatus() == TreatmentStatus.PLANNED).count());
        treatmentStats.put("completed", filteredTreatments.stream().filter(t -> t.getStatus() == TreatmentStatus.COMPLETED).count());
        treatmentStats.put("cancelled", filteredTreatments.stream().filter(t -> t.getStatus() == TreatmentStatus.CANCELLED).count());
        treatmentStats.put("totalValue", totalTreatmentValue);

        List<Bill> filteredBills = bills.findAllByOrderByBillDateDescIdDesc().stream()
            .filter(b -> b.getStatus() != BillStatus.CANCELLED)
            .filter(b -> fromDate == null || !b.getBillDate().isBefore(fromDate))
            .filter(b -> toDate == null || !b.getBillDate().isAfter(toDate))
            .toList();

        BigDecimal totalBilled = filteredBills.stream().map(Bill::getTotalAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalPaidOnBills = filteredBills.stream().map(Bill::getPaidAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalOutstanding = totalBilled.subtract(totalPaidOnBills).max(BigDecimal.ZERO);

        List<Payment> filteredPayments = payments.findAllByOrderByPaymentDateDescIdDesc().stream()
            .filter(p -> fromDate == null || !p.getPaymentDate().isBefore(fromDate))
            .filter(p -> toDate == null || !p.getPaymentDate().isAfter(toDate))
            .toList();

        BigDecimal totalCollected = filteredPayments.stream().map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        Map<String, BigDecimal> paymentByMethod = new LinkedHashMap<>();
        for (PaymentMethod method : PaymentMethod.values()) {
            BigDecimal sum = filteredPayments.stream()
                .filter(p -> p.getPaymentMethod() == method)
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
            paymentByMethod.put(method.name(), sum);
        }

        Map<String, Object> billingSummary = new LinkedHashMap<>();
        billingSummary.put("totalBills", filteredBills.size());
        billingSummary.put("totalBilled", totalBilled);
        billingSummary.put("totalCollected", totalCollected);
        billingSummary.put("totalOutstanding", totalOutstanding);
        billingSummary.put("unpaidCount", filteredBills.stream().filter(b -> b.getStatus() == BillStatus.UNPAID).count());
        billingSummary.put("partiallyPaidCount", filteredBills.stream().filter(b -> b.getStatus() == BillStatus.PARTIALLY_PAID).count());
        billingSummary.put("paidCount", filteredBills.stream().filter(b -> b.getStatus() == BillStatus.PAID).count());

        Map<YearMonth, MonthlyRow> monthly = new TreeMap<>(Comparator.reverseOrder());
        for (Bill b : filteredBills) {
            YearMonth ym = YearMonth.from(b.getBillDate());
            MonthlyRow row = monthly.computeIfAbsent(ym, k -> new MonthlyRow(k.toString()));
            row.billed = row.billed.add(b.getTotalAmount());
        }
        for (Payment p : filteredPayments) {
            YearMonth ym = YearMonth.from(p.getPaymentDate());
            MonthlyRow row = monthly.computeIfAbsent(ym, k -> new MonthlyRow(k.toString()));
            row.collected = row.collected.add(p.getAmount());
        }
        for (Appointment a : filteredAppointments) {
            YearMonth ym = YearMonth.from(a.getAppointmentDate());
            MonthlyRow row = monthly.computeIfAbsent(ym, k -> new MonthlyRow(k.toString()));
            row.appointments++;
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("totalPatients", totalPatients);
        response.put("activePatients", activePatients);
        response.put("totalDoctors", totalDoctors);
        response.put("activeDoctors", activeDoctors);
        response.put("appointmentStats", appointmentStats);
        response.put("treatmentStats", treatmentStats);
        response.put("billingSummary", billingSummary);
        response.put("paymentByMethod", paymentByMethod);
        response.put("monthlySummary", monthly.values());
        return response;
    }

    public static class MonthlyRow {
        public String month;
        public BigDecimal billed = BigDecimal.ZERO;
        public BigDecimal collected = BigDecimal.ZERO;
        public long appointments = 0;

        public MonthlyRow(String month) {
            this.month = month;
        }
    }
}
