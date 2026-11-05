package com.ptms.curriculum;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CurriculumVersionRepository extends JpaRepository<CurriculumVersion, UUID> {
    List<CurriculumVersion> findByProgrammeId(UUID programmeId);
    Optional<CurriculumVersion> findByProgrammeIdAndStatus(UUID programmeId, String status);
}
