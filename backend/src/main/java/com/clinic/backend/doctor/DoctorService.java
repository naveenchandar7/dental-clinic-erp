package com.clinic.backend.doctor;

import com.clinic.backend.doctor.dto.CreateDoctorRequest;
import com.clinic.backend.doctor.dto.DoctorResponse;
import com.clinic.backend.doctor.dto.UpdateDoctorRequest;
import com.clinic.backend.user.Role;
import com.clinic.backend.user.User;
import com.clinic.backend.user.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;

@Service
public class DoctorService {

    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DoctorService(DoctorRepository doctorRepository, UserRepository userRepository,
                         PasswordEncoder passwordEncoder) {
        this.doctorRepository = doctorRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<DoctorResponse> findAll() {
        return doctorRepository.findAllByOrderByIdAsc()
                .stream().map(DoctorResponse::from).toList();
    }

    @Transactional
    public DoctorResponse update(String doctorId, UpdateDoctorRequest request) {
        Doctor doctor = doctorRepository.findByDoctorId(doctorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));

        String registrationNumber = request.registrationNumber().trim().toUpperCase(Locale.ROOT);
        if (!doctor.getRegistrationNumber().equalsIgnoreCase(registrationNumber)
                && doctorRepository.existsByRegistrationNumberIgnoreCase(registrationNumber)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This medical registration number is already registered");
        }

        doctor.updateProfile(
                request.fullName().trim(),
                request.phone().trim(),
                request.qualification().trim(),
                request.specialization().trim(),
                request.experience(),
                registrationNumber,
                request.joiningDate()
        );
        return DoctorResponse.from(doctorRepository.save(doctor));
    }

    @Transactional
    public DoctorResponse updateStatus(String doctorId, boolean active) {
        Doctor doctor = doctorRepository.findByDoctorId(doctorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));
        doctor.setActive(active);
        return DoctorResponse.from(doctorRepository.save(doctor));
    }

    @Transactional
    public DoctorResponse create(CreateDoctorRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String registrationNumber = request.registrationNumber().trim().toUpperCase(Locale.ROOT);

        if (doctorRepository.existsByEmailIgnoreCase(email) || userRepository.existsByUsername(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        if (doctorRepository.existsByRegistrationNumberIgnoreCase(registrationNumber)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This medical registration number is already registered");
        }

        User user = new User();
        user.setUsername(email);
        user.setPassword(passwordEncoder.encode(request.temporaryPassword()));
        user.setFullName(request.fullName().trim());
        user.setRole(Role.DOCTOR);
        user.setActive(true);
        user.setMustChangePassword(true);
        User savedUser = userRepository.save(user);

        long nextNumber = doctorRepository.count() + 1;
        String doctorId = "DOC" + String.format("%03d", nextNumber);

        Doctor doctor = new Doctor(
                doctorId,
                request.fullName().trim(),
                email,
                request.phone().trim(),
                request.qualification().trim(),
                request.specialization().trim(),
                request.experience(),
                registrationNumber,
                request.joiningDate(),
                savedUser
        );

        return DoctorResponse.from(doctorRepository.save(doctor));
    }
}
