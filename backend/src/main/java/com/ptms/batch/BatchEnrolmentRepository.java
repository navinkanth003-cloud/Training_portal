package com.ptms.batch;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface BatchEnrolmentRepository extends JpaRepository<BatchEnrolment, UUID> {
    List<BatchEnrolment> findByBatchIdAndStatus(UUID batchId, String status);
    List<BatchEnrolment> findByBatchId(UUID batchId);
    Optional<BatchEnrolment> findByStudentIdAndStatus(UUID studentId, String status);
    List<BatchEnrolment> findAllByStudentIdAndStatus(UUID studentId, String status);
    Optional<BatchEnrolment> findByBatchIdAndStudentIdAndStatus(UUID batchId, UUID studentId, String status);

    @Query("SELECT COUNT(be) FROM BatchEnrolment be WHERE be.batch.id = :batchId AND be.status = 'ACTIVE'")
    long countActiveEnrolments(@Param("batchId") UUID batchId);

    @Query("SELECT be FROM BatchEnrolment be JOIN FETCH be.student s JOIN FETCH s.user WHERE be.batch.id = :batchId AND be.status = 'ACTIVE'")
    List<BatchEnrolment> findActiveWithStudentByBatchId(@Param("batchId") UUID batchId);
}
