package com.ptms.curriculum;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface CurriculumModuleRepository extends JpaRepository<CurriculumModule, UUID> {
    List<CurriculumModule> findByCurriculumVersionIdOrderByDayNumberAsc(UUID versionId);
    Optional<CurriculumModule> findByCurriculumVersionIdAndDayNumber(UUID versionId, Integer dayNumber);
}
