package com.clinic.backend.payment;

import com.clinic.backend.payment.dto.PaymentRequest;
import com.clinic.backend.payment.dto.PaymentResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/billing/payments")
public class PaymentController {
    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping
    public List<PaymentResponse> listPayments(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) PaymentMethod method,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate) {
        return paymentService.findAll(search, method, fromDate, toDate);
    }

    @GetMapping("/{paymentId}")
    public PaymentResponse getPayment(@PathVariable String paymentId) {
        return paymentService.findByPaymentId(paymentId);
    }

    @GetMapping("/by-bill/{billNumber}")
    public List<PaymentResponse> listByBill(@PathVariable String billNumber) {
        return paymentService.findByBill(billNumber);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PaymentResponse recordPayment(@Valid @RequestBody PaymentRequest request, Authentication authentication) {
        return paymentService.recordPayment(request, authentication.getName());
    }
}
