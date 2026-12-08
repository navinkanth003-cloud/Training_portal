package com.ptms.audit;

import com.ptms.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    @Transactional
    public void record(UUID userId, String action, String entityType, UUID entityId, String detail) {
        String json = "{\"detail\":\"" + (detail == null ? "" : detail.replace("\\", "\\\\").replace("\"", "'")) + "\"}";
        auditLogRepository.save(AuditLog.builder()
                .user(userId == null ? null : userRepository.findById(userId).orElse(null))
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .detail(json)
                .build());
    }

    @Transactional(readOnly = true)
    public List<AuditEntry> recent() {
        return auditLogRepository.findRecent().stream().limit(100).map(entry -> new AuditEntry(
                entry.getId(),
                entry.getUser() != null ? entry.getUser().getFullName() : "System",
                entry.getAction(),
                entry.getEntityType(),
                entry.getDetail(),
                entry.getCreatedAt()
        )).toList();
    }

    public record AuditEntry(
            UUID id,
            String actor,
            String action,
            String entityType,
            String detail,
            java.time.LocalDateTime createdAt
    ) {}
}
