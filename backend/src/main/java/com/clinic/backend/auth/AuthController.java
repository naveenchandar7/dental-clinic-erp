package com.clinic.backend.auth;

import com.clinic.backend.audit.AuditLogService;
import com.clinic.backend.auth.dto.AdminSetupRequest;
import com.clinic.backend.auth.dto.LoginRequest;
import com.clinic.backend.auth.dto.LoginResponse;
import com.clinic.backend.auth.dto.RefreshResponse;
import com.clinic.backend.user.Role;
import com.clinic.backend.user.User;
import com.clinic.backend.user.UserRepository;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private static final String REFRESH_COOKIE = "dentalcare_refresh";

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;
    private final boolean cookieSecure;
    private final boolean demoLoginEnabled;

    public AuthController(
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            RefreshTokenService refreshTokenService,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuditLogService auditLogService,
            @Value("${app.auth.cookie-secure:false}") boolean cookieSecure,
            @Value("${app.demo-login.enabled:false}") boolean demoLoginEnabled) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.auditLogService = auditLogService;
        this.cookieSecure = cookieSecure;
        this.demoLoginEnabled = demoLoginEnabled;
    }

    @GetMapping("/setup-status")
    public ResponseEntity<?> setupStatus() {
        return ResponseEntity.ok(Map.of(
                "setupRequired", !userRepository.existsByRole(Role.ADMIN)));
    }

    /**
     * Public only until the first ADMIN account is created.
     * After that, this endpoint refuses all further setup attempts.
     */
    @PostMapping("/setup-admin")
    @Transactional
    public ResponseEntity<?> setupAdmin(@Valid @RequestBody AdminSetupRequest request) {
        if (userRepository.existsByRole(Role.ADMIN)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "An administrator account already exists."));
        }

        if (!request.password().equals(request.confirmPassword())) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Password and confirm password do not match."));
        }

        String username = request.username().trim();
        if (userRepository.existsByUsername(username)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("error", "Username is already in use."));
        }

        User admin = new User();
        admin.setFullName(request.fullName().trim());
        admin.setUsername(username);
        admin.setPassword(passwordEncoder.encode(request.password()));
        admin.setRole(Role.ADMIN);
        admin.setActive(true);
        admin.setMustChangePassword(true);
        userRepository.save(admin);
        auditLogService.log(admin.getUsername(), "ADMIN", "CREATE", "AUTH", admin.getUsername(), "Initial administrator account created");

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(Map.of("message", "Administrator account created successfully."));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.username().trim(), request.password()));

            User user = userRepository.findByUsername(authentication.getName()).orElseThrow();
            String role = authentication.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .findFirst().orElseThrow().replaceFirst("^ROLE_", "");

            String accessToken = jwtService.generateToken(user.getUsername(), role);
            RefreshTokenService.IssuedRefreshToken refresh = refreshTokenService.issue(user.getUsername());
            auditLogService.log(user.getUsername(), role, "LOGIN", "AUTH", user.getUsername(), "User signed in");

            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, refreshCookie(refresh.value(),
                            Duration.between(Instant.now(), refresh.expiresAt())).toString())
                    .body(new LoginResponse(accessToken, user.getUsername(), user.getFullName(), role));
        } catch (BadCredentialsException exception) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid username or password"));
        } catch (DisabledException exception) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "This account is disabled"));
        } catch (LockedException exception) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "This account is locked"));
        }
    }

    @PostMapping("/refresh")
    public ResponseEntity<?> refresh(
            @CookieValue(name = REFRESH_COOKIE, required = false) String rawRefreshToken) {
        try {
            if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
                throw new RefreshTokenService.InvalidRefreshTokenException();
            }
            RefreshTokenService.IssuedRefreshToken rotated = refreshTokenService.rotate(rawRefreshToken);
            User user = userRepository.findByUsername(rotated.username())
                    .orElseThrow(RefreshTokenService.InvalidRefreshTokenException::new);

            String role = user.getRole().name();
            String accessToken = jwtService.generateToken(user.getUsername(), role);
            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, refreshCookie(rotated.value(),
                            Duration.between(Instant.now(), rotated.expiresAt())).toString())
                    .body(new RefreshResponse(accessToken, user.getUsername(), user.getFullName(), role));
        } catch (RefreshTokenService.InvalidRefreshTokenException exception) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .header(HttpHeaders.SET_COOKIE, clearRefreshCookie().toString())
                    .body(Map.of("error", "Session expired. Please sign in again."));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = REFRESH_COOKIE, required = false) String rawRefreshToken,
            Authentication authentication) {
        refreshTokenService.revoke(rawRefreshToken);
        if (authentication != null) {
            auditLogService.log(authentication.getName(), null, "LOGOUT", "AUTH", authentication.getName(), "User signed out");
        }
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, clearRefreshCookie().toString())
                .build();
    }

    private ResponseCookie refreshCookie(String value, Duration maxAge) {
        return ResponseCookie.from(REFRESH_COOKIE, value)
                .httpOnly(true)
                .secure(cookieSecure)
                .sameSite("Strict")
                .path("/api/auth")
                .maxAge(maxAge.isNegative() ? Duration.ZERO : maxAge)
                .build();
    }

    private ResponseCookie clearRefreshCookie() {
        return refreshCookie("", Duration.ZERO);
    }

    @GetMapping("/demo-users")
    public ResponseEntity<?> demoUsers() {
        if (!demoLoginEnabled) {
            return ResponseEntity.ok(Map.of("enabled", false, "users", java.util.List.of()));
        }
        var active = userRepository.findAll().stream()
                .filter(u -> u.isActive() && !u.isLocked())
                .toList();
        java.util.List<Map<String, String>> picked = new java.util.ArrayList<>();
        active.stream().filter(u -> u.getRole() == Role.ADMIN).limit(1)
                .forEach(u -> picked.add(Map.of("username", u.getUsername(), "fullName", u.getFullName(), "role", u.getRole().name())));
        active.stream().filter(u -> u.getRole() == Role.RECEPTIONIST).limit(1)
                .forEach(u -> picked.add(Map.of("username", u.getUsername(), "fullName", u.getFullName(), "role", u.getRole().name())));
        active.stream().filter(u -> u.getRole() == Role.DOCTOR).limit(3)
                .forEach(u -> picked.add(Map.of("username", u.getUsername(), "fullName", u.getFullName(), "role", u.getRole().name())));
        return ResponseEntity.ok(Map.of("enabled", true, "users", picked));
    }

    @PostMapping("/demo-login")
    @Transactional
    public ResponseEntity<?> demoLogin(@RequestBody Map<String, String> body) {
        if (!demoLoginEnabled) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "Demo login is disabled."));
        }
        String username = body.getOrDefault("username", "").trim();
        User user = userRepository.findByUsername(username).orElse(null);
        if (user == null || !user.isActive() || user.isLocked()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Demo user account is not available or inactive."));
        }
        String role = user.getRole().name();
        String accessToken = jwtService.generateToken(user.getUsername(), role);
        RefreshTokenService.IssuedRefreshToken refreshToken = refreshTokenService.issue(user.getUsername());
        auditLogService.log(user.getUsername(), role, "DEMO_LOGIN", "AUTH", user.getUsername(), "Quick demo sign in");
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, refreshCookie(refreshToken.value(),
                        Duration.between(Instant.now(), refreshToken.expiresAt())).toString())
                .body(new LoginResponse(accessToken, user.getUsername(), user.getFullName(), role));
    }
}
