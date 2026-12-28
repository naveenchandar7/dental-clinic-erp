package com.clinic.backend.billing;

import com.clinic.backend.billing.dto.BillRequest;
import com.clinic.backend.billing.dto.BillResponse;
import com.clinic.backend.treatment.TreatmentRepository;
import com.clinic.backend.treatment.dto.TreatmentResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/billing")
public class BillingController {
    private final BillService billService;
    private final TreatmentRepository treatmentRepository;

    public BillingController(BillService billService, TreatmentRepository treatmentRepository) {
        this.billService = billService;
        this.treatmentRepository = treatmentRepository;
    }

    @GetMapping("/bills")
    public List<BillResponse> listBills(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) BillStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate) {
        return billService.findAll(search, status, fromDate, toDate);
    }

    @GetMapping("/bills/{billNumber}")
    public BillResponse getBill(@PathVariable String billNumber) {
        return billService.findByBillNumber(billNumber);
    }

    @PostMapping("/bills")
    @ResponseStatus(HttpStatus.CREATED)
    public BillResponse createBill(@Valid @RequestBody BillRequest request, Authentication authentication) {
        return billService.create(request, authentication != null ? authentication.getName() : "SYSTEM");
    }

    @PutMapping("/bills/{billNumber}")
    public BillResponse updateBill(@PathVariable String billNumber, @Valid @RequestBody BillRequest request, Authentication authentication) {
        return billService.update(billNumber, request, authentication != null ? authentication.getName() : "SYSTEM");
    }

    @PatchMapping("/bills/{billNumber}/cancel")
    public BillResponse cancelBill(@PathVariable String billNumber, Authentication authentication) {
        return billService.cancel(billNumber, authentication != null ? authentication.getName() : "SYSTEM");
    }

    @GetMapping("/treatments")
    public List<TreatmentResponse> listTreatmentsForBilling(@RequestParam(required = false) String patientId) {
        return treatmentRepository.findAllByOrderByTreatmentDateDescIdDesc().stream()
            .filter(t -> patientId == null || patientId.isBlank() || t.getPatient().getPatientId().equals(patientId))
            .map(TreatmentResponse::from)
            .toList();
    }
}
