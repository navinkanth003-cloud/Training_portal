package com.ptms.attendance;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AttendanceRecordRepository extends JpaRepository<AttendanceRecord, UUID> {

    List<AttendanceRecord> findBySessionId(UUID sessionId);
    List<AttendanceRecord> findByStudentId(UUID studentId);
    Optional<AttendanceRecord> findBySessionIdAndStudentId(UUID sessionId, UUID studentId);

    @Query("SELECT COUNT(ar) FROM AttendanceRecord ar WHERE ar.student.id = :studentId AND ar.status IN ('PRESENT', 'LATE')")
    long countAttendedSessions(@Param("studentId") UUID studentId);

    @Query("SELECT COUNT(ar) FROM AttendanceRecord ar WHERE ar.student.id = :studentId AND ar.status <> 'EXCUSED'")
    long countTotalMarkedSessions(@Param("studentId") UUID studentId);

    @Query("SELECT ar FROM AttendanceRecord ar JOIN FETCH ar.student s JOIN FETCH s.user WHERE ar.session.id = :sessionId")
    List<AttendanceRecord> findWithStudentBySessionId(@Param("sessionId") UUID sessionId);
}
