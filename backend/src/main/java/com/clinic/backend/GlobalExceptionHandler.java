package com.clinic.backend;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidationErrors(MethodArgumentNotValidException exception) {
        Map<String, String> fieldErrors = exception.getBindingResult().getFieldErrors().stream()
            .collect(Collectors.toMap(
                error -> error.getField(),
                error -> error.getDefaultMessage() == null ? "Invalid value" : error.getDefaultMessage(),
                (first, second) -> first,
                LinkedHashMap::new
            ));
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Please correct the highlighted fields.");
        response.put("fieldErrors", fieldErrors);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleResponseStatusException(ResponseStatusException exception) {
        String reason = exception.getReason() == null ? "Unable to complete the request." : exception.getReason();
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", reason);
        response.put("detail", reason);
        return ResponseEntity.status(exception.getStatusCode()).body(response);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<Map<String, Object>> handleUnreadableBody(HttpMessageNotReadableException exception) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Invalid request format. Please check your entered values and try again.");
        response.put("detail", "Invalid request format. Please check your entered values and try again.");
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<Map<String, Object>> handleDataIntegrityViolation(DataIntegrityViolationException exception) {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "A duplicate record or invalid reference conflicts with existing data.");
        response.put("detail", "A duplicate record or invalid reference conflicts with existing data.");
        return ResponseEntity.status(HttpStatus.CONFLICT).body(response);
    }
}