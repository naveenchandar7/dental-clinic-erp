package com.clinic.backend.auth;

import com.clinic.backend.auth.dto.LoginRequest;
import com.clinic.backend.auth.dto.LoginResponse;
import com.clinic.backend.auth.dto.RefreshResponse;
import com.clinic.backend.user.User;
import com.clinic.backend.user.UserRepository;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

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
    private final boolean cookieSecure;
    private final long refreshHours;

    public AuthController(
            AuthenticationManager authenticationManager,
            JwtService jwtService,
            RefreshTokenService refreshTokenService,
            UserRepository userRepository,
            @Value("${app.auth.cookie-secure:false}") boolean cookieSecure,
            @Value("${app.auth.refresh-token-hours:12}") long refreshHours) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.refreshTokenService = refreshTokenService;
        this.userRepository = userRepository;
        this.cookieSecure = cookieSecure;
        this.refreshHours = refreshHours;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
        try {
            Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(
                            request.username().trim(), request.password()));

            User user = userRepository.findByUsername(authentication.getName())
                    .orElseThrow();
            String role = authentication.getAuthorities().stream()
                    .map(GrantedAuthority::getAuthority)
                    .findFirst().orElseThrow()
                    .replaceFirst("^ROLE_", "");

            String accessToken = jwtService.generateToken(user.getUsername(), role);
            RefreshTokenService.IssuedRefreshToken refresh =
                    refreshTokenService.issue(user.getUsername());

            ResponseCookie cookie = refreshCookie(refresh.value(),
                    Duration.between(Instant.now(), refresh.expiresAt()));
            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, cookie.toString())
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
            RefreshTokenService.IssuedRefreshToken rotated =
                    refreshTokenService.rotate(rawRefreshToken);
            User user = userRepository.findByUsername(
                    refreshTokenServiceUsernameFallback(rawRefreshToken, rotated))
                    .orElseThrow(RefreshTokenService.InvalidRefreshTokenException::new);

            String role = user.getRole().name();
            String accessToken = jwtService.generateToken(user.getUsername(), role);
            ResponseCookie cookie = refreshCookie(rotated.value(),
                    Duration.between(Instant.now(), rotated.expiresAt()));

            return ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, cookie.toString())
                    .body(new RefreshResponse(accessToken, user.getUsername(), user.getFullName(), role));
        } catch (RefreshTokenService.InvalidRefreshTokenException exception) {
            return unauthorizedAndClearCookie();
        }
    }

    // The rotated token is associated with the authenticated user inside the service;
    // username is returned by the service result in the next implementation refinement.
    private String refreshTokenServiceUsernameFallback(
            String oldToken, RefreshTokenService.IssuedRefreshToken rotated) {
        return refreshTokenService.findUsername(rotated.value());
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(
            @CookieValue(name = REFRESH_COOKIE, required = false) String rawRefreshToken) {
        refreshTokenService.revoke(rawRefreshToken);
        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, clearRefreshCookie().toString())
                .build();
    }

    private ResponseEntity<?> unauthorizedAndClearCookie() {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .header(HttpHeaders.SET_COOKIE, clearRefreshCookie().toString())
                .body(Map.of("error", "Session expired. Please sign in again."));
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
}
