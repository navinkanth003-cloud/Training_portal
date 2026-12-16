package com.ptms.curriculum;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CurriculumVersionRepository extends JpaRepository<CurriculumVersion, UUID> {
    List<CurriculumVersion> findByProgrammeId(UUID programmeId);
    List<CurriculumVersion> findByProgrammeIdAndStatusOrderByVersionNumberDesc(UUID programmeId, String status);

    default Optional<CurriculumVersion> currentForProgramme(UUID programmeId) {
        List<CurriculumVersion> published = findByProgrammeIdAndStatusOrderByVersionNumberDesc(programmeId, "PUBLISHED");
        if (!published.isEmpty()) return Optional.of(published.get(0));
        return findByProgrammeId(programmeId).stream().findFirst();
    }
}
