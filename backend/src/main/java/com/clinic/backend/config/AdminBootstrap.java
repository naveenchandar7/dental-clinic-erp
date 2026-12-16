package com.clinic.backend.config;

import com.clinic.backend.user.Role;
import com.clinic.backend.user.User;
import com.clinic.backend.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the first administrator only when explicitly enabled for initial setup.
 * Disable app.admin-bootstrap.enabled after provisioning the first admin.
 */
@Component
@ConditionalOnProperty(
        name = "app.admin-bootstrap.enabled",
        havingValue = "true"
)
public class AdminBootstrap implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${ADMIN_BOOTSTRAP_USERNAME:}")
    private String username;

    @Value("${ADMIN_BOOTSTRAP_FULL_NAME:}")
    private String fullName;

    @Value("${ADMIN_BOOTSTRAP_PASSWORD:}")
    private String password;

    public AdminBootstrap(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) {
        // Never create a second administrator.
        if (userRepository.existsByRole(Role.ADMIN)) {
            return;
        }

        if (username == null || username.isBlank()
                || fullName == null || fullName.isBlank()
                || password == null || password.length() < 12) {
            throw new IllegalStateException(
                    "Admin bootstrap requires ADMIN_BOOTSTRAP_USERNAME, "
                    + "ADMIN_BOOTSTRAP_FULL_NAME and an ADMIN_BOOTSTRAP_PASSWORD "
                    + "of at least 12 characters.");
        }

        String normalizedUsername = username.trim();
        if (userRepository.existsByUsername(normalizedUsername)) {
            throw new IllegalStateException(
                    "The configured bootstrap username is already in use.");
        }

        User admin = new User();
        admin.setUsername(normalizedUsername);
        admin.setFullName(fullName.trim());
        admin.setPassword(passwordEncoder.encode(password));
        admin.setRole(Role.ADMIN);
        admin.setActive(true);
        admin.setMustChangePassword(true);

        userRepository.save(admin);
    }
}
