package com.ptms.assessment;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AssessmentAttemptRepository extends JpaRepository<AssessmentAttempt, UUID> {
    List<AssessmentAttempt> findByTemplateId(UUID templateId);
    List<AssessmentAttempt> findByStudentId(UUID studentId);
    Optional<AssessmentAttempt> findByTemplateIdAndStudentId(UUID templateId, UUID studentId);
}
