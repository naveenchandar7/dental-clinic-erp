package com.clinic.backend.reports;

import com.clinic.backend.appointment.Appointment;
import com.clinic.backend.appointment.AppointmentRepository;
import com.clinic.backend.appointment.AppointmentStatus;
import com.clinic.backend.appointment.dto.AppointmentResponse;
import com.clinic.backend.billing.BillRepository;
import com.clinic.backend.billing.BillStatus;
import com.clinic.backend.patient.Patient;
import com.clinic.backend.patient.PatientRepository;
import com.clinic.backend.patient.dto.PatientResponse;
import com.clinic.backend.payment.Payment;
import com.clinic.backend.payment.PaymentRepository;
import com.clinic.backend.treatment.TreatmentRepository;
import com.clinic.backend.treatment.TreatmentStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
public class DashboardController {
    private final PatientRepository patients;
    private final AppointmentRepository appointments;
    private final TreatmentRepository treatments;
    private final BillRepository bills;
    private final PaymentRepository payments;

    public DashboardController(PatientRepository patients, AppointmentRepository appointments,
                               TreatmentRepository treatments, BillRepository bills, PaymentRepository payments) {
        this.patients = patients;
        this.appointments = appointments;
        this.treatments = treatments;
        this.bills = bills;
        this.payments = payments;
    }

    @GetMapping("/api/admin/dashboard")
    @Transactional(readOnly = true)
    public Map<String, Object> adminDashboard() {
        LocalDate today = LocalDate.now();
        List<Appointment> allAppts = appointments.findAll();
        long todayAppts = allAppts.stream().filter(a -> a.getAppointmentDate().equals(today)).count();
        long completedTreatmentsToday = treatments.findAll().stream()
            .filter(t -> t.getTreatmentDate().equals(today) && t.getStatus() == TreatmentStatus.COMPLETED)
            .count();

        BigDecimal totalBilled = bills.sumActiveTotalAmount();
        BigDecimal totalPaid = bills.sumActivePaidAmount();
        BigDecimal pendingPayments = totalBilled.subtract(totalPaid).max(BigDecimal.ZERO);

        BigDecimal todayRevenue = payments.findAllByOrderByPaymentDateDescIdDesc().stream()
            .filter(p -> p.getPaymentDate().equals(today))
            .map(Payment::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<AppointmentResponse> upcoming = allAppts.stream()
            .filter(a -> !a.getAppointmentDate().isBefore(today) && a.getStatus() != AppointmentStatus.CANCELLED)
            .sorted(Comparator.comparing(Appointment::getAppointmentDate).thenComparing(Appointment::getStartTime))
            .limit(5)
            .map(AppointmentResponse::from)
            .toList();

        List<PatientResponse> recentPatients = patients.findAll().stream()
            .sorted(Comparator.comparing(Patient::getId).reversed())
            .limit(5)
            .map(PatientResponse::from)
            .toList();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("stats", List.of(
            Map.of("label", "Total Patients", "value", patients.count(), "subtitle", "Registered patient records", "icon", "patients"),
            Map.of("label", "Today's Appointments", "value", todayAppts, "subtitle", "Visits scheduled for today", "icon", "appointments"),
            Map.of("label", "Completed Treatments", "value", completedTreatmentsToday, "subtitle", "Treatments completed today", "icon", "completed"),
            Map.of("label", "Pending Payments", "value", pendingPayments, "isCurrency", true, "subtitle", "Outstanding patient balances", "icon", "pending"),
            Map.of("label", "Today's Revenue", "value", todayRevenue, "isCurrency", true, "subtitle", "Payments collected today", "icon", "revenue")
        ));
        res.put("upcomingAppointments", upcoming);
        res.put("recentPatients", recentPatients);
        return res;
    }

    @GetMapping("/api/reception/dashboard")
    @Transactional(readOnly = true)
    public Map<String, Object> receptionDashboard() {
        LocalDate today = LocalDate.now();
        List<Appointment> allAppts = appointments.findAll();
        long waitingToday = allAppts.stream()
            .filter(a -> a.getAppointmentDate().equals(today) && a.getStatus() == AppointmentStatus.CHECKED_IN)
            .count();
        long inChairToday = allAppts.stream()
            .filter(a -> a.getAppointmentDate().equals(today) && a.getStatus() == AppointmentStatus.IN_CONSULTATION)
            .count();
        long completedToday = allAppts.stream()
            .filter(a -> a.getAppointmentDate().equals(today) && a.getStatus() == AppointmentStatus.COMPLETED)
            .count();
        BigDecimal paymentsToday = payments.findAllByOrderByPaymentDateDescIdDesc().stream()
            .filter(p -> p.getPaymentDate().equals(today))
            .map(Payment::getAmount)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<AppointmentResponse> todayQueue = allAppts.stream()
            .filter(a -> a.getAppointmentDate().equals(today) && a.getStatus() != AppointmentStatus.CANCELLED)
            .sorted(Comparator.comparing(Appointment::getStartTime))
            .limit(15)
            .map(AppointmentResponse::from)
            .toList();

        List<PatientResponse> recentPatients = patients.findAll().stream()
            .sorted(Comparator.comparing(Patient::getId).reversed())
            .limit(5)
            .map(PatientResponse::from)
            .toList();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("stats", List.of(
            Map.of("label", "Waiting / Checked-In", "value", waitingToday, "subtitle", "Patients waiting for doctor", "icon", "pending"),
            Map.of("label", "In Consultation", "value", inChairToday, "subtitle", "Currently with doctor", "icon", "appointments"),
            Map.of("label", "Completed Today", "value", completedToday, "subtitle", "Ready for billing / next visit", "icon", "completed"),
            Map.of("label", "Payments Collected", "value", paymentsToday, "isCurrency", true, "subtitle", "Payments received today", "icon", "revenue")
        ));
        res.put("upcomingAppointments", todayQueue);
        res.put("recentPatients", recentPatients);
        return res;
    }

    @GetMapping("/api/doctor/dashboard")
    @Transactional(readOnly = true)
    public Map<String, Object> doctorDashboard(Authentication authentication) {
        LocalDate today = LocalDate.now();
        String email = authentication.getName();
        List<Appointment> myAppts = appointments.findAll().stream()
            .filter(a -> a.getDoctor().getEmail().equalsIgnoreCase(email))
            .toList();

        long waitingForMe = myAppts.stream().filter(a -> a.getAppointmentDate().equals(today) && a.getStatus() == AppointmentStatus.CHECKED_IN).count();
        long scheduledToday = myAppts.stream().filter(a -> a.getAppointmentDate().equals(today) && a.getStatus() == AppointmentStatus.SCHEDULED).count();
        long completedToday = myAppts.stream().filter(a -> a.getAppointmentDate().equals(today) && a.getStatus() == AppointmentStatus.COMPLETED).count();
        long myTreatments = treatments.findByDoctor_EmailIgnoreCaseOrderByTreatmentDateDescIdDesc(email).size();

        List<AppointmentResponse> upcoming = myAppts.stream()
            .filter(a -> !a.getAppointmentDate().isBefore(today) && a.getStatus() != AppointmentStatus.CANCELLED && a.getStatus() != AppointmentStatus.NO_SHOW)
            .sorted(Comparator.comparing(Appointment::getAppointmentDate).thenComparing(Appointment::getStartTime))
            .limit(10)
            .map(AppointmentResponse::from)
            .toList();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("stats", List.of(
            Map.of("label", "Waiting for You", "value", waitingForMe, "subtitle", "Checked-in patients ready now", "icon", "pending"),
            Map.of("label", "Scheduled Today", "value", scheduledToday, "subtitle", "Upcoming visits today", "icon", "appointments"),
            Map.of("label", "Completed Today", "value", completedToday, "subtitle", "Consultations finished today", "icon", "completed"),
            Map.of("label", "Treatment Records", "value", myTreatments, "subtitle", "Total procedures recorded", "icon", "records")
        ));
        res.put("upcomingAppointments", upcoming);
        res.put("recentPatients", List.of());
        return res;
    }
}
