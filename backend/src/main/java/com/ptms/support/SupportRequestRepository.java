package com.ptms.support;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SupportRequestRepository extends JpaRepository<SupportRequest, UUID> {
    List<SupportRequest> findByRequesterIdOrderByCreatedAtDesc(UUID requesterId);

    @Query("SELECT s FROM SupportRequest s JOIN FETCH s.requester ORDER BY s.createdAt DESC")
    List<SupportRequest> findRecent();
}
