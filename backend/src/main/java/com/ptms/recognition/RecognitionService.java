package com.ptms.recognition;

import com.ptms.batch.Batch;
import com.ptms.batch.BatchEnrolmentRepository;
import com.ptms.batch.BatchRepository;
import com.ptms.common.exception.BusinessException;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.notification.NotificationService;
import com.ptms.student.Student;
import com.ptms.student.StudentRepository;
import com.ptms.teacher.TeacherRepository;
import com.ptms.timetable.TrainingSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class RecognitionService {

    private final RecognitionEventRepository eventRepository;
    private final StudentBadgeRepository badgeRepository;
    private final StudentRepository studentRepository;
    private final BatchRepository batchRepository;
    private final BatchEnrolmentRepository enrolmentRepository;
    private final TeacherRepository teacherRepository;
    private final TrainingSessionRepository sessionRepository;
    private final NotificationService notificationService;

    @Transactional
    public void award(Student student, String eventKey, String kind, int points, String reason) {
        if (student == null || eventRepository.findByEventKey(eventKey).isPresent()) {
            return;
        }
        eventRepository.save(RecognitionEvent.builder()
                .student(student)
                .eventKey(eventKey)
                .kind(kind)
                .points(points)
                .reason(reason)
                .build());
        grantBadges(student);
    }

    @Transactional(readOnly = true)
    public Mine mine(UUID userId) {
        Student student = studentRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found"));
        return new Mine(
                eventRepository.sumPoints(student.getId()),
                badgeRepository.findByStudentIdOrderByEarnedAtAsc(student.getId()).stream()
                        .map(badge -> new BadgeView(badge.getBadgeCode(), badge.getTitle(), badge.getDetail(), badge.getEarnedAt()))
                        .toList(),
                eventRepository.findTop8ByStudentIdOrderByCreatedAtDesc(student.getId()).stream()
                        .map(event -> new EventView(event.getPoints(), event.getReason(), event.getCreatedAt()))
                        .toList()
        );
    }

    @Transactional(readOnly = true)
    public List<BoardRow> board(UUID userId, boolean teacher, UUID batchId) {
        List<Batch> batches = visibleBatches(userId, teacher, batchId);
        List<BoardRow> rows = new ArrayList<>();
        for (Batch batch : batches) {
            enrolmentRepository.findActiveWithStudentByBatchId(batch.getId()).forEach(enrolment -> {
                Student student = enrolment.getStudent();
                rows.add(new BoardRow(
                        student.getRegisterNumber(),
                        student.getUser().getFullName(),
                        batch.getBatchName(),
                        eventRepository.sumPoints(student.getId()),
                        badgeRepository.countByStudentId(student.getId())
                ));
            });
        }
        rows.sort(Comparator.comparingInt(BoardRow::points).reversed());
        return rows;
    }

    private List<Batch> visibleBatches(UUID userId, boolean teacher, UUID batchId) {
        if (!teacher) {
            if (batchId == null) {
                return batchRepository.findAll();
            }
            return List.of(batchRepository.findById(batchId)
                    .orElseThrow(() -> new ResourceNotFoundException("Batch not found")));
        }
        var trainer = teacherRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Teacher profile not found"));
        Set<UUID> allowed = new LinkedHashSet<>();
        sessionRepository.findByTeacherId(trainer.getId()).forEach(session -> allowed.add(session.getBatch().getId()));
        if (batchId != null && !allowed.contains(batchId)) {
            throw new BusinessException("That batch is not on your timetable");
        }
        List<Batch> batches = new ArrayList<>();
        for (UUID id : allowed) {
            if (batchId == null || batchId.equals(id)) {
                batchRepository.findById(id).ifPresent(batches::add);
            }
        }
        return batches;
    }

    private void grantBadges(Student student) {
        UUID studentId = student.getId();
        int points = eventRepository.sumPoints(studentId);
        maybeGrant(student, "FIRST_STEP", "First step", "You earned your first training point.", eventRepository.sumPoints(studentId) > 0);
        maybeGrant(student, "ON_TIME", "On time", "You submitted an assignment before the deadline.", eventRepository.countByStudentIdAndKind(studentId, "ASSIGNMENT_ON_TIME") >= 1);
        maybeGrant(student, "STEADY", "Steady attendance", "You were marked present for three sessions.", eventRepository.countByStudentIdAndKind(studentId, "ATTENDANCE_PRESENT") >= 3);
        maybeGrant(student, "VOICE", "Feedback given", "You sent named feedback for a session.", eventRepository.countByStudentIdAndKind(studentId, "FEEDBACK") >= 1);
        maybeGrant(student, "PREPARED", "Test taken", "You submitted an assessment.", eventRepository.countByStudentIdAndKind(studentId, "ASSESSMENT") >= 1);
        maybeGrant(student, "MOMENTUM", "Building momentum", "You reached 30 points.", points >= 30);
    }

    private void maybeGrant(Student student, String code, String title, String detail, boolean earned) {
        if (!earned || badgeRepository.findByStudentIdAndBadgeCode(student.getId(), code).isPresent()) {
            return;
        }
        badgeRepository.save(StudentBadge.builder()
                .student(student)
                .badgeCode(code)
                .title(title)
                .detail(detail)
                .earnedAt(LocalDateTime.now())
                .build());
        notificationService.createNotification(
                student.getUser().getId(),
                "Badge earned",
                title + ". " + detail,
                "RECOGNITION",
                "BADGE",
                student.getId()
        );
    }

    public record Mine(int points, List<BadgeView> badges, List<EventView> recent) {}
    public record BadgeView(String code, String title, String detail, LocalDateTime earnedAt) {}
    public record EventView(int points, String reason, LocalDateTime earnedAt) {}
    public record BoardRow(String registerNumber, String name, String batchName, int points, long badges) {}
}
