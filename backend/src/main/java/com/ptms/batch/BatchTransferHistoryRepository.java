package com.ptms.batch;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface BatchTransferHistoryRepository extends JpaRepository<BatchTransferHistory, UUID> {
    List<BatchTransferHistory> findByEnrolmentId(UUID enrolmentId);
}
