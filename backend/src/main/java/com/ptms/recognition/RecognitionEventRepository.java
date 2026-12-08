package com.ptms.recognition;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RecognitionEventRepository extends JpaRepository<RecognitionEvent, UUID> {
    Optional<RecognitionEvent> findByEventKey(String eventKey);

    List<RecognitionEvent> findTop8ByStudentIdOrderByCreatedAtDesc(UUID studentId);

    long countByStudentIdAndKind(UUID studentId, String kind);

    @Query("SELECT COALESCE(SUM(event.points), 0) FROM RecognitionEvent event WHERE event.student.id = :studentId")
    int sumPoints(@Param("studentId") UUID studentId);
}
