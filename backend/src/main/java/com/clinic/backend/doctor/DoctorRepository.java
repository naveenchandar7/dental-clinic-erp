package com.clinic.backend.doctor;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {
    java.util.Optional<Doctor> findByDoctorId(String doctorId);
    java.util.Optional<Doctor> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByRegistrationNumberIgnoreCase(String registrationNumber);
    List<Doctor> findAllByOrderByIdAsc();
}
