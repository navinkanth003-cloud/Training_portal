package com.ptms.certificate;

import com.ptms.attendance.AttendanceRecordRepository;
import com.ptms.audit.AuditService;
import com.ptms.batch.BatchEnrolmentRepository;
import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.notification.NotificationService;
import com.ptms.programme.Programme;
import com.ptms.programme.ProgrammeRepository;
import com.ptms.settings.SettingsService;
import com.ptms.student.Student;
import com.ptms.student.StudentRepository;
import com.ptms.timetable.TrainingSession;
import com.ptms.timetable.TrainingSessionRepository;
import com.ptms.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CertificateService {

    private final CertificateRepository certificateRepository;
    private final StudentRepository studentRepository;
    private final ProgrammeRepository programmeRepository;
    private final BatchEnrolmentRepository enrolmentRepository;
    private final TrainingSessionRepository sessionRepository;
    private final AttendanceRecordRepository attendanceRepository;
    private final SettingsService settingsService;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public Eligibility check(UUID studentId, UUID programmeId, UUID collegeId) {
        Student student = studentRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found"));
        Programme programme = programmeRepository.findById(programmeId)
                .orElseThrow(() -> new ResourceNotFoundException("Programme not found"));
        if (collegeId != null) {
            if (student.getCollege() == null || !collegeId.equals(student.getCollege().getId())
                    || programme.getCollege() == null || !collegeId.equals(programme.getCollege().getId())) {
                throw new BusinessException("That record is outside your college");
            }
        }
        var settings = settingsService.current();
        var enrolment = enrolmentRepository.findByStudentIdAndStatus(studentId, "ACTIVE");
        if (enrolment.isEmpty() || !enrolment.get().getBatch().getProgramme().getId().equals(programmeId)) {
            return new Eligibility(false, "The student is not in an active batch for this programme", BigDecimal.ZERO, BigDecimal.ZERO, null);
        }
        long attended = attendanceRepository.countAttendedSessions(studentId);
        long total = attendanceRepository.countTotalMarkedSessions(studentId);
        BigDecimal attendance = percent(attended, total);
        List<TrainingSession> sessions = sessionRepository.findByBatchId(enrolment.get().getBatch().getId()).stream()
                .filter(session -> !"CANCELLED".equals(session.getStatus()))
                .toList();
        long completed = sessions.stream().filter(session -> "COMPLETED".equals(session.getStatus())).count();
        BigDecimal sessionsPct = percent(completed, sessions.size());
        boolean eligible = attendance.doubleValue() >= settings.completionAttendance().doubleValue()
                && sessionsPct.doubleValue() >= settings.completionSessionPercent().doubleValue()
                && total > 0
                && !sessions.isEmpty();
        String reason = eligible
                ? "Eligible"
                : "Needs attendance of " + settings.completionAttendance() + "% and " + settings.completionSessionPercent() + "% of sessions completed. Current attendance " + attendance + "%, sessions " + sessionsPct + "%.";
        var existing = certificateRepository.findByStudentIdAndProgrammeId(studentId, programmeId).map(this::map).orElse(null);
        return new Eligibility(eligible, reason, attendance, sessionsPct, existing);
    }

    @Transactional
    public CertificateView issue(UUID studentId, UUID programmeId, UUID actorId, UUID collegeId) {
        Eligibility eligibility = check(studentId, programmeId, collegeId);
        if (eligibility.certificate() != null) {
            return eligibility.certificate();
        }
        if (!eligibility.eligible()) {
            throw new BusinessException(eligibility.reason());
        }
        Student student = studentRepository.findById(studentId).orElseThrow();
        Programme programme = programmeRepository.findById(programmeId).orElseThrow();
        Certificate saved = certificateRepository.save(Certificate.builder()
                .student(student)
                .programme(programme)
                .certificateCode("PTMS-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .issuedAt(LocalDateTime.now())
                .issuedBy(actorId == null ? null : userRepository.findById(actorId).orElse(null))
                .attendancePercentage(eligibility.attendancePercentage())
                .sessionPercentage(eligibility.sessionPercentage())
                .build());
        notificationService.createNotification(student.getUser().getId(), "Certificate issued",
                programme.getName() + " certificate " + saved.getCertificateCode() + " is ready.",
                "CERTIFICATE", "CERTIFICATE", saved.getId());
        auditService.record(actorId, "CERTIFICATE_ISSUED", "CERTIFICATE", saved.getId(), saved.getCertificateCode());
        return map(saved);
    }

    @Transactional(readOnly = true)
    public List<CertificateView> mine(UUID userId) {
        Student student = studentRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        return certificateRepository.findByStudentId(student.getId()).stream().map(this::map).toList();
    }

    @Transactional(readOnly = true)
    public CertificateView verify(String code) {
        Certificate certificate = certificateRepository.findByCertificateCode(code == null ? "" : code.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("No certificate matches that code"));
        return map(certificate);
    }

    private BigDecimal percent(long part, long whole) {
        if (whole <= 0) return BigDecimal.ZERO;
        return BigDecimal.valueOf(part * 100.0 / whole).setScale(1, RoundingMode.HALF_UP);
    }

    private CertificateView map(Certificate certificate) {
        return new CertificateView(
                certificate.getId(),
                certificate.getCertificateCode(),
                certificate.getStudent().getUser().getFullName(),
                certificate.getStudent().getRegisterNumber(),
                certificate.getProgramme().getName(),
                certificate.getIssuedAt(),
                certificate.getAttendancePercentage(),
                certificate.getSessionPercentage()
        );
    }

    public record Eligibility(boolean eligible, String reason, BigDecimal attendancePercentage, BigDecimal sessionPercentage, CertificateView certificate) {}

    public record CertificateView(
            UUID id,
            String code,
            String studentName,
            String registerNumber,
            String programmeName,
            LocalDateTime issuedAt,
            BigDecimal attendancePercentage,
            BigDecimal sessionPercentage
    ) {}
}
