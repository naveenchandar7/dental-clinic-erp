package com.clinic.backend.user;

import com.clinic.backend.audit.AuditLogService;
import com.clinic.backend.doctor.Doctor;
import com.clinic.backend.doctor.DoctorRepository;
import com.clinic.backend.user.dto.CreateUserRequest;
import com.clinic.backend.user.dto.ResetPasswordRequest;
import com.clinic.backend.user.dto.UpdateUserRequest;
import com.clinic.backend.user.dto.UserResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/users")
public class UserManagementController {
    private final UserRepository users;
    private final DoctorRepository doctors;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    public UserManagementController(UserRepository users, DoctorRepository doctors,
                                    PasswordEncoder passwordEncoder, AuditLogService auditLogService) {
        this.users = users;
        this.doctors = doctors;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<UserResponse> listUsers() {
        return users.findAll().stream()
            .sorted(Comparator.comparing(User::getId))
            .map(u -> UserResponse.from(u, doctors.findByUser_Id(u.getId()).orElse(null)))
            .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public UserResponse createUser(@Valid @RequestBody CreateUserRequest request, Authentication authentication) {
        String normalizedUsername = request.username().trim();
        if (users.existsByUsername(normalizedUsername)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username is already in use");
        }
        if (request.role() == Role.DOCTOR) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Doctor accounts must be created through Doctor Management so a Doctor profile is linked");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setUsername(normalizedUsername);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setRole(request.role());
        user.setActive(true);
        user.setMustChangePassword(true);
        User saved = users.save(user);

        auditLogService.log(authentication.getName(), "ADMIN", "CREATE", "USER",
            saved.getUsername(), "Created user with role " + saved.getRole());

        return UserResponse.from(saved, null);
    }

    @PutMapping("/{id}")
    @Transactional
    public UserResponse updateUser(@PathVariable Long id, @Valid @RequestBody UpdateUserRequest request,
                                   Authentication authentication) {
        User user = users.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        Doctor linkedDoctor = doctors.findByUser_Id(user.getId()).orElse(null);
        if (linkedDoctor != null || user.getRole() == Role.DOCTOR) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "Doctor accounts must be managed through Doctor Management.");
        }
        if (request.role() == Role.DOCTOR) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Cannot assign DOCTOR role without a Doctor profile");
        }
        if (user.getUsername().equalsIgnoreCase(authentication.getName()) && (!request.active() || request.role() != Role.ADMIN)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "You cannot deactivate or demote your own administrator account");
        }

        user.setFullName(request.fullName().trim());
        user.setRole(request.role());
        user.setActive(request.active());
        User saved = users.save(user);

        auditLogService.log(authentication.getName(), "ADMIN", "UPDATE", "USER",
            saved.getUsername(), "Updated user details (role=" + saved.getRole() + ", active=" + saved.isActive() + ")");

        return UserResponse.from(saved, linkedDoctor);
    }

    @PatchMapping("/{id}/status")
    @Transactional
    public UserResponse toggleStatus(@PathVariable Long id, @RequestBody Map<String, Boolean> body,
                                     Authentication authentication) {
        User user = users.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        Doctor linkedDoctor = doctors.findByUser_Id(user.getId()).orElse(null);
        if (linkedDoctor != null || user.getRole() == Role.DOCTOR) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "Doctor login account status must be managed through Doctor Management.");
        }
        boolean active = Boolean.TRUE.equals(body.get("active"));
        if (user.getUsername().equalsIgnoreCase(authentication.getName()) && !active) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "You cannot deactivate your own account");
        }
        user.setActive(active);
        User saved = users.save(user);

        auditLogService.log(authentication.getName(), "ADMIN", "STATUS_CHANGE", "USER",
            saved.getUsername(), "Set user active=" + active);

        return UserResponse.from(saved, linkedDoctor);
    }

    @PatchMapping("/{id}/reset-password")
    @Transactional
    public Map<String, String> resetPassword(@PathVariable Long id, @Valid @RequestBody ResetPasswordRequest request,
                                             Authentication authentication) {
        User user = users.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        Doctor linkedDoctor = doctors.findByUser_Id(user.getId()).orElse(null);
        if (linkedDoctor != null || user.getRole() == Role.DOCTOR) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                "Doctor password reset must be managed through Doctor Management.");
        }
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        user.setMustChangePassword(true);
        user.setLocked(false);
        user.setFailedLoginAttempts(0);
        users.save(user);

        auditLogService.log(authentication.getName(), "ADMIN", "PASSWORD_RESET", "USER",
            user.getUsername(), "Administrator reset password for user");

        return Map.of("message", "Password reset successfully");
    }
}
