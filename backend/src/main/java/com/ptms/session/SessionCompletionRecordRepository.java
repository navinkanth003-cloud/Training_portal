package com.ptms.session;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface SessionCompletionRecordRepository extends JpaRepository<SessionCompletionRecord, UUID> {
    Optional<SessionCompletionRecord> findBySessionId(UUID sessionId);
}
