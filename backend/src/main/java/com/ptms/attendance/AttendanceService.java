package com.ptms.attendance;

import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.student.Student;
import com.ptms.student.StudentRepository;
import com.ptms.timetable.TrainingSession;
import com.ptms.timetable.TrainingSessionRepository;
import com.ptms.user.User;
import com.ptms.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class AttendanceService {

    private final AttendanceRecordRepository recordRepository;
    private final AttendanceCorrectionRepository correctionRepository;
    private final TrainingSessionRepository sessionRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public List<AttendanceDto.RecordResponse> getSessionAttendance(UUID sessionId) {
        return recordRepository.findWithStudentBySessionId(sessionId).stream()
                .map(this::mapRecordToResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public List<AttendanceDto.RecordResponse> markSessionAttendance(AttendanceDto.MarkSessionRequest request, UUID markedByUserId) {
        TrainingSession session = sessionRepository.findById(request.sessionId())
                .orElseThrow(() -> new ResourceNotFoundException("Session not found with id: " + request.sessionId()));

        User markedBy = markedByUserId != null ? userRepository.findById(markedByUserId).orElse(null) : null;
        List<AttendanceRecord> savedRecords = new ArrayList<>();

        for (AttendanceDto.MarkSingleRequest entry : request.records()) {
            Student student = studentRepository.findById(entry.studentId()).orElse(null);
            if (student == null) continue;

            AttendanceRecord record = recordRepository.findBySessionIdAndStudentId(session.getId(), student.getId())
                    .orElseGet(() -> AttendanceRecord.builder()
                            .session(session)
                            .student(student)
                            .build());

            record.setStatus(entry.status().toUpperCase());
            record.setMarkedBy(markedBy);
            record.setMarkedAt(LocalDateTime.now());

            savedRecords.add(recordRepository.save(record));
        }

        return savedRecords.stream().map(this::mapRecordToResponse).collect(Collectors.toList());
    }

    @Transactional
    public AttendanceDto.CorrectionResponse requestCorrection(AttendanceDto.CorrectionRequest request, UUID requestedByUserId) {
        AttendanceRecord record = recordRepository.findById(request.attendanceId())
                .orElseThrow(() -> new ResourceNotFoundException("Attendance record not found with id: " + request.attendanceId()));

        User requestedBy = requestedByUserId != null ? userRepository.findById(requestedByUserId).orElse(null) : null;

        AttendanceCorrection correction = AttendanceCorrection.builder()
                .attendanceRecord(record)
                .oldStatus(record.getStatus())
                .newStatus(request.newStatus().toUpperCase())
                .reason(request.reason())
                .requestedBy(requestedBy)
                .status("PENDING")
                .build();

        return mapCorrectionToResponse(correctionRepository.save(correction));
    }

    @Transactional
    public AttendanceDto.CorrectionResponse approveCorrection(UUID correctionId, boolean approve, UUID approvedByUserId) {
        AttendanceCorrection correction = correctionRepository.findById(correctionId)
                .orElseThrow(() -> new ResourceNotFoundException("Correction request not found with id: " + correctionId));

        User approvedBy = approvedByUserId != null ? userRepository.findById(approvedByUserId).orElse(null) : null;
        correction.setApprovedBy(approvedBy);

        if (approve) {
            correction.setStatus("APPROVED");
            AttendanceRecord record = correction.getAttendanceRecord();
            record.setStatus(correction.getNewStatus());
            recordRepository.save(record);
        } else {
            correction.setStatus("REJECTED");
        }

        return mapCorrectionToResponse(correctionRepository.save(correction));
    }

    @Transactional(readOnly = true)
    public List<AttendanceDto.CorrectionResponse> getPendingCorrections() {
        return correctionRepository.findByStatus("PENDING").stream()
                .map(this::mapCorrectionToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public AttendanceDto.StudentSummary getStudentAttendanceSummary(UUID studentId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + studentId));

        long attended = recordRepository.countAttendedSessions(studentId);
        long total = recordRepository.countTotalMarkedSessions(studentId);
        double pct = total > 0 ? (double) attended / total * 100.0 : 0.0;

        return new AttendanceDto.StudentSummary(
                student.getId(),
                student.getRegisterNumber(),
                student.getUser().getFullName(),
                attended,
                total,
                Math.round(pct * 100.0) / 100.0
        );
    }

    public AttendanceDto.RecordResponse mapRecordToResponse(AttendanceRecord ar) {
        return new AttendanceDto.RecordResponse(
                ar.getId(),
                ar.getSession().getId(),
                ar.getStudent().getId(),
                ar.getStudent().getRegisterNumber(),
                ar.getStudent().getUser().getFullName(),
                ar.getStatus(),
                ar.getMarkedBy() != null ? ar.getMarkedBy().getFullName() : null,
                ar.getMarkedAt()
        );
    }

    public AttendanceDto.CorrectionResponse mapCorrectionToResponse(AttendanceCorrection c) {
        return new AttendanceDto.CorrectionResponse(
                c.getId(),
                c.getAttendanceRecord().getId(),
                c.getAttendanceRecord().getStudent().getUser().getFullName(),
                c.getAttendanceRecord().getStudent().getRegisterNumber(),
                c.getOldStatus(),
                c.getNewStatus(),
                c.getReason(),
                c.getRequestedBy() != null ? c.getRequestedBy().getFullName() : null,
                c.getApprovedBy() != null ? c.getApprovedBy().getFullName() : null,
                c.getStatus(),
                c.getCreatedAt()
        );
    }
}
