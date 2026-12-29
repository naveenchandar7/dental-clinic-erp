package com.clinic.backend.treatment;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface TreatmentRepository extends JpaRepository<Treatment, Long> {
    List<Treatment> findAllByOrderByTreatmentDateDescIdDesc();
    List<Treatment> findByDoctor_EmailIgnoreCaseOrderByTreatmentDateDescIdDesc(String email);
    List<Treatment> findByPatient_PatientIdOrderByTreatmentDateDescIdDesc(String patientId);
    Optional<Treatment> findByTreatmentId(String treatmentId);
}
