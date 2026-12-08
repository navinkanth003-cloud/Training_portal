package com.ptms.feedback;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface StudentFeedbackRepository extends JpaRepository<StudentFeedback, UUID> {
    List<StudentFeedback> findBySessionId(UUID sessionId);
    List<StudentFeedback> findByStudentId(UUID studentId);
    java.util.Optional<StudentFeedback> findBySessionIdAndStudentId(UUID sessionId, UUID studentId);

    @Query("SELECT f FROM StudentFeedback f ORDER BY f.createdAt DESC")
    List<StudentFeedback> findAllByOrderByCreatedAtDesc();
}
