package com.ptms.assignment;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AssignmentRepository extends JpaRepository<Assignment, UUID> {
    List<Assignment> findByModuleId(UUID moduleId);
    List<Assignment> findByBatchId(UUID batchId);
    Page<Assignment> findByStatus(String status, Pageable pageable);
}
