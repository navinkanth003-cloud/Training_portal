package com.ptms.attendance;

import com.ptms.common.exception.BusinessException;
import com.ptms.audit.AuditService;
import com.ptms.notification.NotificationService;
import com.ptms.recognition.RecognitionService;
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
import java.util.Set;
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
    private final NotificationService notificationService;
    private final AuditService auditService;
    private final RecognitionService recognitionService;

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

            AttendanceRecord stored = recordRepository.save(record);
            awardAttendance(student, stored);
            savedRecords.add(stored);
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
    public AttendanceDto.CorrectionResponse approveCorrection(UUID correctionId, boolean approve, String decisionNote, UUID approvedByUserId, Set<UUID> allowed) {
        AttendanceCorrection correction = correctionRepository.findById(correctionId)
                .orElseThrow(() -> new ResourceNotFoundException("Correction request not found with id: " + correctionId));
        if (allowed != null) {
            var batch = correction.getAttendanceRecord().getSession().getBatch();
            if (batch == null || !allowed.contains(batch.getId())) {
                throw new BusinessException("That record is outside the batches you can access");
            }
        }

        User approvedBy = approvedByUserId != null ? userRepository.findById(approvedByUserId).orElse(null) : null;
        correction.setApprovedBy(approvedBy);

        String note = decisionNote == null || decisionNote.isBlank() ? "Reviewed by the vendor admin." : decisionNote.trim();
        correction.setDecisionNote(note);
        if (approve) {
            correction.setStatus("APPROVED");
            AttendanceRecord record = correction.getAttendanceRecord();
            record.setStatus(correction.getNewStatus());
            recordRepository.save(record);
            awardAttendance(record.getStudent(), record);
        } else {
            correction.setStatus("REJECTED");
        }
        AttendanceCorrection saved = correctionRepository.save(correction);
        if (saved.getRequestedBy() != null) {
            notificationService.createNotification(
                    saved.getRequestedBy().getId(),
                    "Attendance correction " + saved.getStatus().toLowerCase(),
                    note,
                    "ATTENDANCE",
                    "ATTENDANCE",
                    saved.getAttendanceRecord().getId()
            );
        }
        auditService.record(approvedByUserId, approve ? "ATTENDANCE_CORRECTION_APPROVED" : "ATTENDANCE_CORRECTION_REJECTED",
                "ATTENDANCE", saved.getAttendanceRecord().getId(), note);
        return mapCorrectionToResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<AttendanceDto.CorrectionResponse> getPendingCorrections(Set<UUID> allowed) {
        return correctionRepository.findByStatus("PENDING").stream()
                .filter(item -> allowed == null || (item.getAttendanceRecord().getSession().getBatch() != null
                        && allowed.contains(item.getAttendanceRecord().getSession().getBatch().getId())))
                .map(this::mapCorrectionToResponse)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public AttendanceDto.MyAttendance getMine(UUID userId) {
        Student student = studentRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        List<AttendanceDto.HistoryRow> rows = recordRepository.findByStudentId(student.getId()).stream()
                .map(record -> new AttendanceDto.HistoryRow(
                        record.getId(),
                        record.getSession().getId(),
                        record.getSession().getSessionDate(),
                        record.getSession().getModule() != null ? record.getSession().getModule().getTitle() : null,
                        record.getSession().getBatch().getBatchName(),
                        record.getStatus()
                ))
                .collect(Collectors.toList());
        AttendanceDto.Breakdown breakdown = new AttendanceDto.Breakdown(
                rows.stream().filter(row -> "PRESENT".equals(row.status())).count(),
                rows.stream().filter(row -> "LATE".equals(row.status())).count(),
                rows.stream().filter(row -> "ABSENT".equals(row.status())).count(),
                rows.stream().filter(row -> "EXCUSED".equals(row.status())).count()
        );
        List<AttendanceDto.CorrectionResponse> corrections = correctionRepository.findForStudent(student.getId()).stream()
                .map(this::mapCorrectionToResponse)
                .collect(Collectors.toList());
        return new AttendanceDto.MyAttendance(getStudentAttendanceSummary(student.getId()), breakdown, rows, corrections);
    }

    @Transactional(readOnly = true)
    public void assertStudentOwns(UUID attendanceId, UUID userId) {
        AttendanceRecord record = recordRepository.findById(attendanceId)
                .orElseThrow(() -> new ResourceNotFoundException("Attendance record not found with id: " + attendanceId));
        if (record.getStudent().getUser() == null || !record.getStudent().getUser().getId().equals(userId)) {
            throw new BusinessException("You can only request a correction for your own attendance");
        }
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

    private void awardAttendance(Student student, AttendanceRecord record) {
        if ("PRESENT".equals(record.getStatus())) {
            recognitionService.award(student, "ATTEND:" + record.getId(), "ATTENDANCE_PRESENT", 2,
                    "Present on " + record.getSession().getSessionDate());
        } else if ("LATE".equals(record.getStatus())) {
            recognitionService.award(student, "ATTEND:" + record.getId(), "ATTENDANCE_LATE", 1,
                    "Late on " + record.getSession().getSessionDate());
        }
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
                c.getDecisionNote(),
                c.getCreatedAt()
        );
    }
}
