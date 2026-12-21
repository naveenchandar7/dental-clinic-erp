package com.clinic.backend.audit;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "audit_logs", indexes = {
    @Index(name = "idx_audit_module_created", columnList = "module,created_at"),
    @Index(name = "idx_audit_username", columnList = "username")
})
public class AuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 254)
    private String username;

    @Column(length = 30)
    private String userRole;

    @Column(nullable = false, length = 40)
    private String action;

    @Column(nullable = false, length = 50)
    private String module;

    @Column(length = 100)
    private String entityReference;

    @Column(length = 1000)
    private String details;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    protected AuditLog() {}

    public AuditLog(String username, String userRole, String action, String module, String entityReference, String details) {
        this.username = username;
        this.userRole = userRole;
        this.action = action;
        this.module = module;
        this.entityReference = entityReference;
        this.details = details;
    }

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public String getUsername() { return username; }
    public String getUserRole() { return userRole; }
    public String getAction() { return action; }
    public String getModule() { return module; }
    public String getEntityReference() { return entityReference; }
    public String getDetails() { return details; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
