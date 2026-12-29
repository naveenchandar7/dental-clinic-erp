package com.clinic.backend.doctor;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {
    java.util.Optional<Doctor> findByDoctorId(String doctorId);
    java.util.Optional<Doctor> findByEmailIgnoreCase(String email);
    java.util.Optional<Doctor> findByUser_Id(Long userId);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByPhone(String phone);
    boolean existsByPhoneAndDoctorIdNot(String phone, String doctorId);
    boolean existsByRegistrationNumberIgnoreCase(String registrationNumber);
    List<Doctor> findAllByOrderByIdAsc();
}
