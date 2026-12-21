package com.clinic.backend.billing;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.math.BigDecimal;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface BillRepository extends JpaRepository<Bill, Long> {
    @EntityGraph(attributePaths = {"patient", "items", "items.treatment"})
    Optional<Bill> findByBillNumber(String billNumber);

    @EntityGraph(attributePaths = {"patient", "items", "items.treatment"})
    List<Bill> findAllByOrderByBillDateDescIdDesc();

    @EntityGraph(attributePaths = {"patient", "items", "items.treatment"})
    List<Bill> findByStatusInOrderByBillDateDescIdDesc(Collection<BillStatus> statuses);

    @Query("SELECT COALESCE(SUM(b.totalAmount), 0) FROM Bill b WHERE b.status <> com.clinic.backend.billing.BillStatus.CANCELLED")
    BigDecimal sumActiveTotalAmount();

    @Query("SELECT COALESCE(SUM(b.paidAmount), 0) FROM Bill b WHERE b.status <> com.clinic.backend.billing.BillStatus.CANCELLED")
    BigDecimal sumActivePaidAmount();

    long countByStatusIn(Collection<BillStatus> statuses);
}
