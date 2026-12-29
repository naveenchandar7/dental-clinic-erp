package com.clinic.backend.doctor;

import com.clinic.backend.audit.AuditLogService;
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
    private final AuditLogService auditLogService;

    public DoctorService(DoctorRepository doctorRepository, UserRepository userRepository,
                         PasswordEncoder passwordEncoder, AuditLogService auditLogService) {
        this.doctorRepository = doctorRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    @Transactional(readOnly = true)
    public List<DoctorResponse> findAll() {
        return doctorRepository.findAllByOrderByIdAsc()
                .stream().map(DoctorResponse::from).toList();
    }

    @Transactional
    public DoctorResponse update(String doctorId, UpdateDoctorRequest request, String actor) {
        Doctor doctor = doctorRepository.findByDoctorId(doctorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));

        String registrationNumber = request.registrationNumber().trim().toUpperCase(Locale.ROOT);
        String phone = request.phone().trim();
        if (doctorRepository.existsByPhoneAndDoctorIdNot(phone, doctorId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Another doctor already uses this phone number");
        }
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
        if (doctor.getUser() != null) {
            doctor.getUser().setFullName(request.fullName().trim());
        }
        Doctor saved = doctorRepository.save(doctor);
        auditLogService.log(actor, "ADMIN", "UPDATE", "DOCTOR", saved.getDoctorId(),
                "Updated doctor profile for " + saved.getFullName());
        return DoctorResponse.from(saved);
    }

    @Transactional
    public DoctorResponse updateStatus(String doctorId, boolean active, String actor) {
        Doctor doctor = doctorRepository.findByDoctorId(doctorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));
        doctor.setActive(active);
        Doctor saved = doctorRepository.save(doctor);
        auditLogService.log(actor, "ADMIN", "STATUS_CHANGE", "DOCTOR", saved.getDoctorId(),
                "Set doctor profile and linked login account active=" + active);
        return DoctorResponse.from(saved);
    }

    @Transactional
    public void resetPassword(String doctorId, String newPassword, String actor) {
        Doctor doctor = doctorRepository.findByDoctorId(doctorId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Doctor not found"));
        User user = doctor.getUser();
        user.setPassword(passwordEncoder.encode(newPassword));
        user.setLocked(false);
        user.setFailedLoginAttempts(0);
        // Do not block login with mustChangePassword=true since no forced password-change UI exists
        user.setMustChangePassword(false);
        userRepository.save(user);
        auditLogService.log(actor, "ADMIN", "PASSWORD_RESET", "DOCTOR", doctor.getDoctorId(),
                "Administrator reset password for linked doctor account " + user.getUsername());
    }

    @Transactional
    public DoctorResponse create(CreateDoctorRequest request, String actor) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        String phone = request.phone().trim();
        String registrationNumber = request.registrationNumber().trim().toUpperCase(Locale.ROOT);

        if (doctorRepository.existsByEmailIgnoreCase(email) || userRepository.existsByUsername(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists");
        }
        if (doctorRepository.existsByPhone(phone)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A doctor with this phone number already exists");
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
        // Do not block login with mustChangePassword=true since no forced password-change UI exists
        user.setMustChangePassword(false);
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

        Doctor saved = doctorRepository.save(doctor);
        auditLogService.log(actor, "ADMIN", "CREATE", "DOCTOR", saved.getDoctorId(),
                "Created doctor profile and linked login account " + savedUser.getUsername());
        return DoctorResponse.from(saved);
    }
}
