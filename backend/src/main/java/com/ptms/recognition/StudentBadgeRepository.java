package com.ptms.recognition;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface StudentBadgeRepository extends JpaRepository<StudentBadge, UUID> {
    List<StudentBadge> findByStudentIdOrderByEarnedAtAsc(UUID studentId);
    Optional<StudentBadge> findByStudentIdAndBadgeCode(UUID studentId, String badgeCode);
    long countByStudentId(UUID studentId);
}
