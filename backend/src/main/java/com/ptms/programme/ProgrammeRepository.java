package com.ptms.programme;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ProgrammeRepository extends JpaRepository<Programme, UUID> {
    List<Programme> findByCollegeId(UUID collegeId);
    Page<Programme> findByCollegeId(UUID collegeId, Pageable pageable);
    Page<Programme> findByStatus(String status, Pageable pageable);
}
