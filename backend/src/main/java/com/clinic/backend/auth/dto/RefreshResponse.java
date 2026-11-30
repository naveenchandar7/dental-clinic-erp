package com.clinic.backend.auth.dto;

public record RefreshResponse(String token, String username, String fullName, String role) {
}
