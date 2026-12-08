package com.ptms.timetable;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SessionTeacherAssignmentRepository extends JpaRepository<SessionTeacherAssignment, UUID> {
    List<SessionTeacherAssignment> findBySessionId(UUID sessionId);

    @Query("SELECT sta FROM SessionTeacherAssignment sta JOIN FETCH sta.session s JOIN FETCH s.batch WHERE sta.teacher.id = :teacherId")
    List<SessionTeacherAssignment> findByTeacherId(@Param("teacherId") UUID teacherId);
}
