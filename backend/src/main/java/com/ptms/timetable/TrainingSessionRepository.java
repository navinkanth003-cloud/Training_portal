package com.ptms.timetable;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

@Repository
public interface TrainingSessionRepository extends JpaRepository<TrainingSession, UUID> {

    List<TrainingSession> findByBatchId(UUID batchId);
    List<TrainingSession> findByModuleId(UUID moduleId);
    List<TrainingSession> findBySessionDate(LocalDate sessionDate);

    @Query("SELECT ts FROM TrainingSession ts WHERE ts.batch.programme.college.id = :collegeId " +
           "AND (:batchId IS NULL OR ts.batch.id = :batchId) " +
           "AND (:fromDate IS NULL OR ts.sessionDate >= :fromDate) " +
           "AND (:toDate IS NULL OR ts.sessionDate <= :toDate) " +
           "ORDER BY ts.sessionDate ASC, ts.startTime ASC")
    List<TrainingSession> findSessions(
            @Param("collegeId") UUID collegeId,
            @Param("batchId") UUID batchId,
            @Param("fromDate") LocalDate fromDate,
            @Param("toDate") LocalDate toDate
    );

    // Conflict Check 1: Batch overlap
    @Query("SELECT ts FROM TrainingSession ts WHERE ts.batch.id = :batchId " +
           "AND ts.sessionDate = :date " +
           "AND (:excludeSessionId IS NULL OR ts.id <> :excludeSessionId) " +
           "AND ((ts.startTime < :endTime AND ts.endTime > :startTime))")
    List<TrainingSession> findBatchOverlaps(
            @Param("batchId") UUID batchId,
            @Param("date") LocalDate date,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("excludeSessionId") UUID excludeSessionId
    );

    // Conflict Check 2: Classroom overlap
    @Query("SELECT ts FROM TrainingSession ts WHERE ts.classroom.id = :classroomId " +
           "AND ts.sessionDate = :date " +
           "AND (:excludeSessionId IS NULL OR ts.id <> :excludeSessionId) " +
           "AND ((ts.startTime < :endTime AND ts.endTime > :startTime))")
    List<TrainingSession> findClassroomOverlaps(
            @Param("classroomId") UUID classroomId,
            @Param("date") LocalDate date,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("excludeSessionId") UUID excludeSessionId
    );

    // Conflict Check 3: Teacher overlap
    @Query("SELECT ts FROM TrainingSession ts JOIN ts.teacherAssignments sta WHERE sta.teacher.id = :teacherId " +
           "AND ts.sessionDate = :date " +
           "AND (:excludeSessionId IS NULL OR ts.id <> :excludeSessionId) " +
           "AND ((ts.startTime < :endTime AND ts.endTime > :startTime))")
    List<TrainingSession> findTeacherOverlaps(
            @Param("teacherId") UUID teacherId,
            @Param("date") LocalDate date,
            @Param("startTime") LocalTime startTime,
            @Param("endTime") LocalTime endTime,
            @Param("excludeSessionId") UUID excludeSessionId
    );

    @Query("SELECT ts FROM TrainingSession ts JOIN ts.teacherAssignments sta WHERE sta.teacher.id = :teacherId " +
           "AND ts.sessionDate >= :fromDate ORDER BY ts.sessionDate ASC, ts.startTime ASC")
    List<TrainingSession> findByTeacherIdUpcoming(@Param("teacherId") UUID teacherId, @Param("fromDate") LocalDate fromDate);

    @Query("SELECT ts FROM TrainingSession ts JOIN ts.teacherAssignments sta WHERE sta.teacher.id = :teacherId ORDER BY ts.sessionDate ASC, ts.startTime ASC")
    List<TrainingSession> findByTeacherId(@Param("teacherId") UUID teacherId);
}
