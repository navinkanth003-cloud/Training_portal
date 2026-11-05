package com.ptms.assessment;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AssessmentTemplateRepository extends JpaRepository<AssessmentTemplate, UUID> {
    List<AssessmentTemplate> findByProgrammeId(UUID programmeId);
    Page<AssessmentTemplate> findByStatus(String status, Pageable pageable);
}
