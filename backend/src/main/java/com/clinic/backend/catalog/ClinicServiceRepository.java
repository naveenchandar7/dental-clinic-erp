package com.clinic.backend.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ClinicServiceRepository extends JpaRepository<ClinicService, Long> {
    List<ClinicService> findAllByOrderByCategoryAscServiceNameAsc();
    List<ClinicService> findByActiveTrueOrderByCategoryAscServiceNameAsc();
    Optional<ClinicService> findByServiceCodeIgnoreCase(String serviceCode);
    boolean existsByServiceCodeIgnoreCase(String serviceCode);
    boolean existsByServiceNameIgnoreCase(String serviceName);
    boolean existsByServiceNameIgnoreCaseAndIdNot(String serviceName, Long id);
}
