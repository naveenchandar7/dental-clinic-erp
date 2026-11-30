package com.clinic.backend.auth;

import com.clinic.backend.user.User;
import com.clinic.backend.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;

@Service
public class RefreshTokenService {
    private final RefreshTokenRepository refreshTokenRepository;
    private final UserRepository userRepository;
    private final SecureRandom secureRandom = new SecureRandom();
    private final long lifetimeHours;

    public RefreshTokenService(
            RefreshTokenRepository refreshTokenRepository,
            UserRepository userRepository,
            @Value("${app.auth.refresh-token-hours:12}") long lifetimeHours) {
        this.refreshTokenRepository = refreshTokenRepository;
        this.userRepository = userRepository;
        this.lifetimeHours = lifetimeHours;
    }

    @Transactional
    public IssuedRefreshToken issue(String username) {
        return createToken(username, Instant.now().plusSeconds(lifetimeHours * 3600));
    }

    @Transactional
    public IssuedRefreshToken rotate(String rawToken) {
        RefreshToken stored = refreshTokenRepository.findByTokenHash(sha256(rawToken))
                .orElseThrow(InvalidRefreshTokenException::new);

        if (!stored.getExpiresAt().isAfter(Instant.now())) {
            refreshTokenRepository.delete(stored);
            throw new InvalidRefreshTokenException();
        }

        User user = userRepository.findByUsername(stored.getUsername())
                .orElseThrow(InvalidRefreshTokenException::new);
        if (!user.isActive() || user.isLocked()) {
            refreshTokenRepository.delete(stored);
            throw new InvalidRefreshTokenException();
        }

        Instant originalExpiry = stored.getExpiresAt();
        String username = stored.getUsername();
        refreshTokenRepository.delete(stored);
        refreshTokenRepository.flush();
        IssuedRefreshToken next = createToken(username, originalExpiry);
        return new IssuedRefreshToken(next.value(), next.expiresAt(), username);
    }

    @Transactional
    public void revoke(String rawToken) {
        if (rawToken != null && !rawToken.isBlank()) {
            refreshTokenRepository.deleteByTokenHash(sha256(rawToken));
        }
    }

    public String findUsername(String rawToken) {
        return refreshTokenRepository.findByTokenHash(sha256(rawToken))
                .map(RefreshToken::getUsername)
                .orElseThrow(InvalidRefreshTokenException::new);
    }

    private IssuedRefreshToken createToken(String username, Instant expiresAt) {
        byte[] bytes = new byte[64];
        secureRandom.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        refreshTokenRepository.save(new RefreshToken(sha256(raw), username, expiresAt));
        return new IssuedRefreshToken(raw, expiresAt, username);
    }

    private String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }

    public record IssuedRefreshToken(String value, Instant expiresAt, String username) {}

    public static class InvalidRefreshTokenException extends RuntimeException {
        public InvalidRefreshTokenException() { super("Refresh token is invalid or expired"); }
    }
}
