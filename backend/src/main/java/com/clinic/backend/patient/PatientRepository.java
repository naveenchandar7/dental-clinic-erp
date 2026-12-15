package com.clinic.backend.patient;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface PatientRepository extends JpaRepository<Patient, Long> {
    List<Patient> findAllByOrderByIdDesc();
    Optional<Patient> findByPatientId(String patientId);
    boolean existsByPhone(String phone);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCaseAndPatientIdNot(String email, String patientId);
    boolean existsByPhoneAndPatientIdNot(String phone, String patientId);
}
