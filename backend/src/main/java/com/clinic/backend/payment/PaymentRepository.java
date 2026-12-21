package com.clinic.backend.payment;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    @EntityGraph(attributePaths = {"bill", "bill.patient"})
    List<Payment> findAllByOrderByPaymentDateDescIdDesc();

    @EntityGraph(attributePaths = {"bill", "bill.patient"})
    Optional<Payment> findByPaymentId(String paymentId);

    @EntityGraph(attributePaths = {"bill", "bill.patient"})
    List<Payment> findByBill_BillNumberOrderByPaymentDateDescIdDesc(String billNumber);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.bill.id = :billId")
    BigDecimal sumByBillId(@Param("billId") Long billId);

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p")
    BigDecimal sumAllPayments();
}
