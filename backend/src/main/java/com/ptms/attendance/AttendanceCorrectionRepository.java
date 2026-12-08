package com.ptms.attendance;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface AttendanceCorrectionRepository extends JpaRepository<AttendanceCorrection, UUID> {
    List<AttendanceCorrection> findByStatus(String status);
    List<AttendanceCorrection> findByAttendanceRecordId(UUID attendanceId);

    @org.springframework.data.jpa.repository.Query("SELECT c FROM AttendanceCorrection c JOIN c.attendanceRecord r WHERE r.student.id = :studentId ORDER BY c.createdAt DESC")
    List<AttendanceCorrection> findForStudent(@org.springframework.data.repository.query.Param("studentId") UUID studentId);
}
