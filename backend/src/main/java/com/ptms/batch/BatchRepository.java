package com.ptms.batch;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BatchRepository extends JpaRepository<Batch, UUID> {
    List<Batch> findByProgrammeId(UUID programmeId);
    Page<Batch> findByProgrammeId(UUID programmeId, Pageable pageable);
    Optional<Batch> findByProgrammeIdAndBatchName(UUID programmeId, String batchName);
    boolean existsByProgrammeIdAndBatchName(UUID programmeId, String batchName);

    @Query("SELECT b FROM Batch b WHERE b.programme.college.id = :collegeId")
    List<Batch> findByCollegeId(@Param("collegeId") UUID collegeId);
}
