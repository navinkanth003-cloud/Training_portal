package com.ptms.assignment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface AssignmentAudienceRepository extends JpaRepository<AssignmentAudience, UUID> {
    List<AssignmentAudience> findByAssignmentId(UUID assignmentId);
}
