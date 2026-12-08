package com.ptms.assessment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface AssessmentFocusEventRepository extends JpaRepository<AssessmentFocusEvent, UUID> {
    List<AssessmentFocusEvent> findByAttemptIdOrderByHappenedAtAsc(UUID attemptId);
}
