package com.ptms.timetable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SessionTeacherAssignmentRepository extends JpaRepository<SessionTeacherAssignment, UUID> {
    List<SessionTeacherAssignment> findBySessionId(UUID sessionId);
    List<SessionTeacherAssignment> findByTeacherId(UUID teacherId);
}
