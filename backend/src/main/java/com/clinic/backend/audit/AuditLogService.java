package com.clinic.backend.audit;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AuditLogService {
    private final AuditLogRepository repository;

    public AuditLogService(AuditLogRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public void log(String username, String userRole, String action, String module, String entityReference, String details) {
        String safeUser = (username == null || username.isBlank()) ? "SYSTEM" : username.trim();
        repository.save(new AuditLog(safeUser, userRole, action, module, entityReference, details));
    }

    @Transactional(readOnly = true)
    public Map<String, Object> search(String search, String module, String action,
                                      LocalDate fromDate, LocalDate toDate, int page, int size) {
        String term = search == null ? "" : search.trim().toLowerCase();
        List<AuditLog> filtered = repository.findAllByOrderByCreatedAtDescIdDesc().stream()
                .filter(l -> module == null || module.isBlank() || l.getModule().equalsIgnoreCase(module))
                .filter(l -> action == null || action.isBlank() || l.getAction().equalsIgnoreCase(action))
                .filter(l -> fromDate == null || !l.getCreatedAt().toLocalDate().isBefore(fromDate))
                .filter(l -> toDate == null || !l.getCreatedAt().toLocalDate().isAfter(toDate))
                .filter(l -> term.isEmpty()
                        || l.getUsername().toLowerCase().contains(term)
                        || (l.getEntityReference() != null && l.getEntityReference().toLowerCase().contains(term))
                        || (l.getDetails() != null && l.getDetails().toLowerCase().contains(term)))
                .toList();

        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), 100);
        int fromIdx = Math.min(safePage * safeSize, filtered.size());
        int toIdx = Math.min(fromIdx + safeSize, filtered.size());

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("items", filtered.subList(fromIdx, toIdx));
        res.put("total", filtered.size());
        res.put("page", safePage);
        res.put("size", safeSize);
        res.put("totalPages", (int) Math.ceil((double) filtered.size() / safeSize));
        return res;
    }
}
