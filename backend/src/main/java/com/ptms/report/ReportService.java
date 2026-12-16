package com.ptms.report;

import com.ptms.assessment.AssessmentAttempt;
import com.ptms.assessment.AssessmentAttemptRepository;
import com.ptms.assessment.AssessmentAudienceRepository;
import com.ptms.assessment.AssessmentTemplate;
import com.ptms.assessment.AssessmentTemplateRepository;
import com.ptms.assignment.AssignmentAudienceRepository;
import com.ptms.assignment.AssignmentRepository;
import com.ptms.assignment.AssignmentSubmissionRepository;
import com.ptms.attendance.AttendanceRecordRepository;
import com.ptms.batch.Batch;
import com.ptms.batch.BatchEnrolmentRepository;
import com.ptms.batch.BatchRepository;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.curriculum.CurriculumModuleRepository;
import com.ptms.curriculum.CurriculumVersionRepository;
import com.ptms.programme.Programme;
import com.ptms.programme.ProgrammeRepository;
import com.ptms.settings.SettingsService;
import jakarta.persistence.EntityNotFoundException;
import com.ptms.student.StudentRepository;
import com.ptms.teacher.TeacherRepository;
import com.ptms.timetable.TrainingSession;
import com.ptms.timetable.TrainingSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ProgrammeRepository programmeRepository;
    private final BatchRepository batchRepository;
    private final BatchEnrolmentRepository enrolmentRepository;
    private final StudentRepository studentRepository;
    private final TrainingSessionRepository sessionRepository;
    private final AttendanceRecordRepository attendanceRepository;
    private final AssignmentRepository assignmentRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final AssessmentAttemptRepository attemptRepository;
    private final AssessmentTemplateRepository templateRepository;
    private final AssessmentAudienceRepository audienceRepository;
    private final AssignmentAudienceRepository assignmentAudienceRepository;
    private final CurriculumVersionRepository versionRepository;
    private final CurriculumModuleRepository moduleRepository;
    private final TeacherRepository teacherRepository;
    private final SettingsService settingsService;

    public record Window(LocalDate from, LocalDate to, UUID batchId) {}

    @Transactional(readOnly = true)
    public ReportDto.AttendanceReport getAttendanceReport(UUID collegeId, Set<UUID> allowed, Window window) {
        List<Batch> batches = batchRepository.findAll().stream()
                .filter(batch -> batchOk(batch, allowed, window))
                .toList();
        List<ReportDto.BatchAttendanceSummary> summaries = new ArrayList<>();

        long totalStudents = 0;
        long totalSessions = 0;

        for (Batch b : batches) {
            long count = enrolmentRepository.countActiveEnrolments(b.getId());
            List<TrainingSession> sessions = sessionsIn(b, window);
            long completed = sessions.stream().filter(s -> "COMPLETED".equals(s.getStatus())).count();
            long attended = 0;
            long countable = 0;
            for (TrainingSession session : sessions) {
                for (var record : attendanceRepository.findBySessionId(session.getId())) {
                    if ("EXCUSED".equals(record.getStatus())) continue;
                    countable++;
                    if ("PRESENT".equals(record.getStatus()) || "LATE".equals(record.getStatus())) attended++;
                }
            }

            totalStudents += count;
            totalSessions += completed;

            double rate = countable > 0 ? Math.round(attended * 1000.0 / countable) / 10.0 : 0.0;
            summaries.add(new ReportDto.BatchAttendanceSummary(b.getId(), b.getBatchName(), count, completed, rate));
        }

        long countableAll = 0;
        long attendedTotal = 0;
        for (Batch batch : batches) {
            for (TrainingSession session : sessionsIn(batch, window)) {
                for (var record : attendanceRepository.findBySessionId(session.getId())) {
                    if ("EXCUSED".equals(record.getStatus())) continue;
                    countableAll++;
                    if ("PRESENT".equals(record.getStatus()) || "LATE".equals(record.getStatus())) attendedTotal++;
                }
            }
        }
        double overallRate = countableAll > 0 ? Math.round(attendedTotal * 1000.0 / countableAll) / 10.0 : 0.0;
        double threshold = settingsService.current().attendanceThreshold().doubleValue();
        return new ReportDto.AttendanceReport(collegeId, totalStudents, totalSessions, overallRate, summaries, threshold,
                "Present and Late count as attended. Excused is left out. A session with no mark is left out. Defaulter line is " + threshold + "%.");
    }

    @Transactional(readOnly = true)
    public List<ReportDto.Defaulter> defaulters(Double threshold, Set<UUID> allowed, Window window) {
        double limit = threshold != null ? threshold : settingsService.current().attendanceThreshold().doubleValue();
        List<ReportDto.Defaulter> rows = new ArrayList<>();
        for (Batch batch : batchRepository.findAll()) {
            if (!batchOk(batch, allowed, window)) continue;
            enrolmentRepository.findActiveWithStudentByBatchId(batch.getId()).forEach(enrolment -> {
                var student = linked(enrolment::getStudent);
                var user = student == null ? null : linked(student::getUser);
                if (student == null || user == null) return;
                long[] marks = marksFor(student.getId(), window);
                long attended = marks[0];
                long total = marks[1];
                double pct = total > 0 ? Math.round(attended * 1000.0 / total) / 10.0 : 0.0;
                boolean openPeriod = window.from() == null && window.to() == null;
                if (total == 0 && openPeriod) {
                    rows.add(new ReportDto.Defaulter(student.getId(), student.getRegisterNumber(), user.getFullName(), batch.getBatchName(), 0, 0, 0, false));
                } else if (total > 0 && pct < limit) {
                    rows.add(new ReportDto.Defaulter(student.getId(), student.getRegisterNumber(), user.getFullName(), batch.getBatchName(), pct, attended, total, true));
                }
            });
        }
        return rows;
    }

    @Transactional(readOnly = true)
    public List<ReportDto.FollowUp> followUps(Set<UUID> allowed, Window window) {
        double limit = settingsService.current().attendanceThreshold().doubleValue();
        LocalDateTime now = LocalDateTime.now();
        List<ReportDto.FollowUp> rows = new ArrayList<>();
        for (Batch batch : batchRepository.findAll()) {
            if (!batchOk(batch, allowed, window)) continue;
            var assignments = assignmentRepository.findByBatchId(batch.getId()).stream()
                    .filter(item -> "PUBLISHED".equals(item.getStatus()) && item.getDueAt() != null && item.getDueAt().isBefore(now))
                    .toList();
            enrolmentRepository.findActiveWithStudentByBatchId(batch.getId()).forEach(enrolment -> {
                var student = linked(enrolment::getStudent);
                var user = student == null ? null : linked(student::getUser);
                if (student == null || user == null) return;
                long[] marks = marksFor(student.getId(), window);
                long attended = marks[0];
                long total = marks[1];
                double pct = total > 0 ? Math.round(attended * 1000.0 / total) / 10.0 : 0.0;
                List<String> reasons = new ArrayList<>();
                if (total == 0 && window.from() == null && window.to() == null) {
                    reasons.add("No attendance recorded");
                } else if (total > 0 && pct < limit) {
                    reasons.add("Attendance " + pct + "% is below " + limit + "%");
                }
                for (var assignment : assignments) {
                    var submission = submissionRepository.findByAssignmentIdAndStudentId(assignment.getId(), student.getId());
                    if (submission.isEmpty() || "DRAFT".equals(submission.get().getStatus())) {
                        reasons.add(assignment.getTitle() + " is past due");
                    }
                }
                if (!reasons.isEmpty()) {
                    rows.add(new ReportDto.FollowUp(
                            student.getId(),
                            student.getRegisterNumber(),
                            user.getFullName(),
                            batch.getBatchName(),
                            student.getDepartment(),
                            pct,
                            reasons
                    ));
                }
            });
        }
        return rows;
    }

    @Transactional(readOnly = true)
    public ReportDto.AssignmentReport assignmentReport(Set<UUID> allowed, Window window) {
        long assignments = 0;
        long waiting = 0;
        long evaluated = 0;
        long drafts = 0;
        List<ReportDto.AssignmentLine> lines = new ArrayList<>();
        for (Batch batch : batchRepository.findAll()) {
            if (!batchOk(batch, allowed, window)) continue;
            long students = enrolmentRepository.countActiveEnrolments(batch.getId());
            for (var assignment : assignmentRepository.findByBatchId(batch.getId())) {
                LocalDateTime when = assignment.getDueAt() != null ? assignment.getDueAt() : assignment.getCreatedAt();
                if (!onDateTime(when, window)) continue;
                assignments++;
                long received = 0;
                long waitingReview = 0;
                long scored = 0;
                for (var submission : submissionRepository.findByAssignmentId(assignment.getId())) {
                    if ("SUBMITTED".equals(submission.getStatus())) {
                        waiting++;
                        waitingReview++;
                        received++;
                    } else if ("EVALUATED".equals(submission.getStatus())) {
                        evaluated++;
                        scored++;
                        received++;
                    } else if ("DRAFT".equals(submission.getStatus())) {
                        drafts++;
                    }
                }
                var audience = assignmentAudienceRepository.findByAssignmentId(assignment.getId());
                long expected = audience.isEmpty() ? students : audience.size();
                long awaiting = Math.max(0, expected - received);
                double rate = expected == 0 ? 0 : Math.round(received * 1000.0 / expected) / 10.0;
                lines.add(new ReportDto.AssignmentLine(
                        assignment.getId(), assignment.getTitle(), batch.getBatchName(), assignment.getDueAt(), assignment.getCreatedAt(),
                        received, awaiting, waitingReview, scored, rate
                ));
            }
        }
        return new ReportDto.AssignmentReport(assignments, waiting, evaluated, drafts, lines);
    }

    @Transactional(readOnly = true)
    public ReportDto.ProgrammeProgressReport getProgrammeProgress(UUID programmeId, Set<UUID> allowed, Window window) {
        Programme programme = programmeRepository.findById(programmeId)
                .orElseThrow(() -> new ResourceNotFoundException("Programme not found with id: " + programmeId));

        List<Batch> batches = batchRepository.findByProgrammeId(programmeId).stream()
                .filter(batch -> batchOk(batch, allowed, window))
                .toList();
        if ((allowed != null || window.batchId() != null) && batches.isEmpty()) {
            throw new ResourceNotFoundException("That programme is outside the batches you can access");
        }
        int days = curriculumDays(programmeId);
        boolean configured = days > 0;
        int plannedSessions = configured ? days * batches.size() : 0;
        long completedSessions = 0;
        long totalEnrolled = 0;

        for (Batch b : batches) {
            totalEnrolled += enrolmentRepository.countActiveEnrolments(b.getId());
            completedSessions += sessionsIn(b, window).stream()
                    .filter(s -> "COMPLETED".equals(s.getStatus()))
                    .count();
        }

        double pct = configured && plannedSessions > 0 ? (double) completedSessions / plannedSessions * 100.0 : 0.0;

        return new ReportDto.ProgrammeProgressReport(
                programme.getId(),
                programme.getName(),
                plannedSessions,
                completedSessions,
                Math.round(pct * 10.0) / 10.0,
                totalEnrolled,
                batches.size(),
                configured
        );
    }

    @Transactional(readOnly = true)
    public ReportDto.ScoreComparison comparison(Set<UUID> allowed, Window window) {
        Map<UUID, double[]> totals = new HashMap<>();
        for (var attempt : attemptRepository.findAll()) {
            var student = linked(attempt::getStudent);
            var template = linked(attempt::getTemplate);
            if (student == null || template == null || attempt.getTotalScore() == null || template.getMaxMarks() == null
                    || template.getMaxMarks().doubleValue() == 0) continue;
            if (!onDateTime(attempt.getCompletedAt() != null ? attempt.getCompletedAt() : attempt.getStartedAt(), window)) continue;
            if (!studentVisible(student.getId(), allowed, window)) continue;
            String type = template.getAssessmentType();
            if (!"PRE_TRAINING".equals(type) && !"POST_TRAINING".equals(type)) continue;
            double[] row = totals.computeIfAbsent(student.getId(), id -> new double[4]);
            double pct = attempt.getTotalScore().doubleValue() * 100.0 / template.getMaxMarks().doubleValue();
            if ("PRE_TRAINING".equals(type)) {
                row[0] += pct;
                row[1] += 1;
            } else {
                row[2] += pct;
                row[3] += 1;
            }
        }
        double pre = 0;
        double post = 0;
        int preCount = 0;
        int postCount = 0;
        int paired = 0;
        for (double[] row : totals.values()) {
            if (row[1] == 0 || row[3] == 0) continue;
            pre += row[0] / row[1];
            post += row[2] / row[3];
            preCount += (int) row[1];
            postCount += (int) row[3];
            paired++;
        }
        Double preAvg = paired == 0 ? null : Math.round(pre / paired * 10.0) / 10.0;
        Double postAvg = paired == 0 ? null : Math.round(post / paired * 10.0) / 10.0;
        return new ReportDto.ScoreComparison(preAvg, postAvg, preCount, postCount, paired,
                preAvg == null || postAvg == null ? null : Math.round((postAvg - preAvg) * 10.0) / 10.0);
    }

    @Transactional(readOnly = true)
    public List<ReportDto.BatchPerformance> batchPerformance(Set<UUID> allowed, Window window) {
        List<ReportDto.BatchPerformance> rows = new ArrayList<>();
        for (Batch batch : batchRepository.findAll()) {
            if (!batchOk(batch, allowed, window)) continue;
            long students = enrolmentRepository.countActiveEnrolments(batch.getId());
            var sessions = sessionsIn(batch, window).stream().filter(session -> !"CANCELLED".equals(session.getStatus())).toList();
            long completed = sessions.stream().filter(session -> "COMPLETED".equals(session.getStatus())).count();
            long attended = 0;
            long countable = 0;
            for (var session : sessions) {
                for (var record : attendanceRepository.findBySessionId(session.getId())) {
                    if ("EXCUSED".equals(record.getStatus())) continue;
                    countable++;
                    if ("PRESENT".equals(record.getStatus()) || "LATE".equals(record.getStatus())) attended++;
                }
            }
            var assignments = assignmentRepository.findByBatchId(batch.getId());
            long submitted = 0;
            for (var assignment : assignments) {
                submitted += submissionRepository.findByAssignmentId(assignment.getId()).stream()
                        .filter(item -> "SUBMITTED".equals(item.getStatus()) || "EVALUATED".equals(item.getStatus()))
                        .count();
            }
            long expected = assignments.size() * students;
            rows.add(new ReportDto.BatchPerformance(
                    batch.getBatchName(),
                    students,
                    countable == 0 ? 0 : Math.round(attended * 1000.0 / countable) / 10.0,
                    expected == 0 ? 0 : Math.round(submitted * 1000.0 / expected) / 10.0,
                    completed,
                    plannedDays(batch) > 0 ? plannedDays(batch) : sessions.size()
            ));
        }
        return rows;
    }

    @Transactional(readOnly = true)
    public List<ReportDto.TrainerPerformance> trainerPerformance(Set<UUID> allowed, Window window) {
        return teacherRepository.findAll().stream().map(teacher -> {
            var sessions = sessionRepository.findByTeacherId(teacher.getId()).stream()
                    .filter(session -> batchOk(linked(session::getBatch), allowed, window) && onDate(session.getSessionDate(), window))
                    .toList();
            var user = linked(teacher::getUser);
            if (user == null) return null;
            if (sessions.isEmpty() && (allowed != null || window.batchId() != null || window.from() != null || window.to() != null)) return null;
            if (allowed != null && sessions.isEmpty()) return null;
            long completed = sessions.stream().filter(session -> "COMPLETED".equals(session.getStatus())).count();
            return new ReportDto.TrainerPerformance(user.getFullName(), sessions.size(), completed);
        }).filter(row -> row != null && row.sessions() > 0).toList();
    }

    @Transactional(readOnly = true)
    public ReportDto.AssessmentReport assessments(Set<UUID> allowed, Window window) {
        List<ReportDto.AssessmentLine> lines = new ArrayList<>();
        for (AssessmentTemplate template : templateRepository.findAll()) {
            if (!"PUBLISHED".equals(template.getStatus()) || !templateVisible(template, allowed, window)) continue;
            if (!onDateTime(template.getCreatedAt(), window) && attemptRepository.findByTemplateId(template.getId()).stream().noneMatch(attempt -> attemptIn(attempt, allowed, window))) {
                if (window.from() != null || window.to() != null) continue;
            }
            List<AssessmentAttempt> attempts = attemptRepository.findByTemplateId(template.getId()).stream()
                    .filter(attempt -> attemptIn(attempt, allowed, window))
                    .toList();
            long inExam = attempts.stream().filter(attempt -> "IN_PROGRESS".equals(attempt.getStatus())).count();
            long awaiting = attempts.stream().filter(attempt -> "SUBMITTED".equals(attempt.getStatus()) || "AUTO_SUBMITTED".equals(attempt.getStatus())).count();
            long graded = attempts.stream().filter(attempt -> "EVALUATED".equals(attempt.getStatus())).count();
            long started = attempts.stream().map(attempt -> linked(attempt::getStudent)).filter(student -> student != null).map(student -> student.getId()).distinct().count();
            long audience = audienceRepository.findByTemplateId(template.getId()).stream()
                    .filter(row -> {
                        var student = linked(row::getStudent);
                        return student != null && studentVisible(student.getId(), allowed, window);
                    })
                    .count();
            long notStarted = Math.max(0, audience - started);
            Double average = null;
            Double passRate = null;
            List<AssessmentAttempt> scored = attempts.stream().filter(attempt -> "EVALUATED".equals(attempt.getStatus()) && attempt.getTotalScore() != null).toList();
            if (!scored.isEmpty() && template.getMaxMarks() != null && template.getMaxMarks().doubleValue() > 0) {
                double sum = scored.stream().mapToDouble(attempt -> attempt.getTotalScore().doubleValue() * 100.0 / template.getMaxMarks().doubleValue()).sum();
                average = Math.round(sum / scored.size() * 10.0) / 10.0;
            }
            if (template.getPassMarks() != null && !scored.isEmpty()) {
                long passed = scored.stream().filter(attempt -> attempt.getTotalScore().compareTo(template.getPassMarks()) >= 0).count();
                passRate = Math.round(passed * 1000.0 / scored.size()) / 10.0;
            }
            lines.add(new ReportDto.AssessmentLine(
                    template.getId(), template.getTitle(), template.getAssessmentType(), template.getCreatedAt(),
                    started, inExam, awaiting, graded, notStarted, average, passRate
            ));
        }
        return new ReportDto.AssessmentReport(lines);
    }

    @Transactional(readOnly = true)
    public List<ReportDto.AssessmentResult> assessmentResults(UUID templateId, Set<UUID> allowed, Window window) {
        AssessmentTemplate template = templateRepository.findById(templateId)
                .orElseThrow(() -> new ResourceNotFoundException("Assessment template not found with id: " + templateId));
        if (!templateVisible(template, allowed, window)) {
            throw new ResourceNotFoundException("That assessment is outside the batches you can access");
        }
        BigDecimal max = template.getMaxMarks();
        BigDecimal pass = template.getPassMarks();
        return attemptRepository.findByTemplateId(templateId).stream()
                .filter(attempt -> attemptIn(attempt, allowed, window))
                .map(attempt -> {
                    var student = linked(attempt::getStudent);
                    var user = student == null ? null : linked(student::getUser);
                    if (student == null || user == null) return null;
                    return new ReportDto.AssessmentResult(
                        attempt.getId(),
                        user.getFullName(),
                        student.getRegisterNumber(),
                        attempt.getStatus(),
                        attempt.getTotalScore(),
                        max,
                        pass != null && attempt.getTotalScore() != null ? attempt.getTotalScore().compareTo(pass) >= 0 : null,
                        attempt.getCompletedAt()
                    );
                })
                .filter(row -> row != null)
                .toList();
    }

    @Transactional(readOnly = true)
    public ReportDto.HoursReport studentHours(Set<UUID> allowed, Window window) {
        Map<UUID, LinkedHashSet<String>> batches = new HashMap<>();
        Map<UUID, com.ptms.student.Student> students = new HashMap<>();
        for (Batch batch : batchRepository.findAll()) {
            if (!batchOk(batch, allowed, window)) continue;
            enrolmentRepository.findActiveWithStudentByBatchId(batch.getId()).forEach(enrolment -> {
                var student = linked(enrolment::getStudent);
                var user = student == null ? null : linked(student::getUser);
                if (student == null || user == null) return;
                students.putIfAbsent(student.getId(), student);
                batches.computeIfAbsent(student.getId(), id -> new LinkedHashSet<>()).add(batch.getBatchName());
            });
        }
        List<ReportDto.StudentHours> lines = new ArrayList<>();
        double grand = 0;
        for (var student : students.values()) {
            double classHours = classHours(student.getId(), allowed, window);
            double assessmentHours = assessmentHours(student.getId(), window);
            long attended = attendedSessions(student.getId(), allowed, window);
            double total = round1(classHours + assessmentHours);
            grand += total;
            String batchName = String.join(", ", batches.getOrDefault(student.getId(), new LinkedHashSet<>()));
            var user = linked(student::getUser);
            lines.add(new ReportDto.StudentHours(
                    student.getId(),
                    student.getRegisterNumber(),
                    user == null ? "" : user.getFullName(),
                    batchName,
                    round1(classHours),
                    round1(assessmentHours),
                    total,
                    attended
            ));
        }
        lines.sort(Comparator.comparingDouble(ReportDto.StudentHours::totalHours).reversed()
                .thenComparing(line -> line.fullName() == null ? "" : line.fullName(), String.CASE_INSENSITIVE_ORDER));
        return new ReportDto.HoursReport(round1(grand), lines.size(), lines,
                "Class hours add the length of each session marked Present or Late. Assessment hours add the time from opening a paper until it is submitted, and stop at that paper's time limit. Absent and excused sessions are left out.");
    }

    private double classHours(UUID studentId, Set<UUID> allowed, Window window) {
        long minutes = 0;
        for (var record : attendanceRepository.findByStudentId(studentId)) {
            if (!"PRESENT".equals(record.getStatus()) && !"LATE".equals(record.getStatus())) continue;
            var session = linked(record::getSession);
            var batch = session == null ? null : linked(session::getBatch);
            if (session == null || !batchOk(batch, allowed, window)) continue;
            if (!onDate(session.getSessionDate(), window)) continue;
            if (session.getStartTime() == null || session.getEndTime() == null) continue;
            long length = Duration.between(session.getStartTime(), session.getEndTime()).toMinutes();
            if (length <= 0 || length > 12 * 60) continue;
            minutes += length;
        }
        return minutes / 60.0;
    }

    private long attendedSessions(UUID studentId, Set<UUID> allowed, Window window) {
        long count = 0;
        for (var record : attendanceRepository.findByStudentId(studentId)) {
            if (!"PRESENT".equals(record.getStatus()) && !"LATE".equals(record.getStatus())) continue;
            var session = linked(record::getSession);
            var batch = session == null ? null : linked(session::getBatch);
            if (session == null || !batchOk(batch, allowed, window)) continue;
            if (!onDate(session.getSessionDate(), window)) continue;
            count++;
        }
        return count;
    }

    private double assessmentHours(UUID studentId, Window window) {
        long minutes = 0;
        for (var attempt : attemptRepository.findByStudentId(studentId)) {
            if (attempt.getStartedAt() == null || attempt.getCompletedAt() == null) continue;
            if (!onDateTime(attempt.getCompletedAt(), window)) continue;
            long length = Duration.between(attempt.getStartedAt(), attempt.getCompletedAt()).toMinutes();
            if (length < 0) continue;
            int cap = 180;
            var template = linked(attempt::getTemplate);
            if (template != null && template.getTimeLimitMinutes() != null && template.getTimeLimitMinutes() > 0) {
                cap = template.getTimeLimitMinutes();
            }
            minutes += Math.min(length, cap);
        }
        return minutes / 60.0;
    }

    private double round1(double hours) {
        return Math.round(hours * 10.0) / 10.0;
    }

    private boolean batchOk(Batch batch, Set<UUID> allowed, Window window) {
        if (batch == null) return false;
        if (allowed != null && !allowed.contains(batch.getId())) return false;
        return window.batchId() == null || window.batchId().equals(batch.getId());
    }

    private boolean onDate(LocalDate date, Window window) {
        if (window.from() == null && window.to() == null) return true;
        if (date == null) return false;
        if (window.from() != null && date.isBefore(window.from())) return false;
        if (window.to() != null && date.isAfter(window.to())) return false;
        return true;
    }

    private boolean onDateTime(LocalDateTime time, Window window) {
        if (window.from() == null && window.to() == null) return true;
        return time != null && onDate(time.toLocalDate(), window);
    }

    private List<TrainingSession> sessionsIn(Batch batch, Window window) {
        return sessionRepository.findByBatchId(batch.getId()).stream()
                .filter(session -> onDate(session.getSessionDate(), window))
                .toList();
    }

    private long[] marksFor(UUID studentId, Window window) {
        long attended = 0;
        long total = 0;
        for (var record : attendanceRepository.findByStudentId(studentId)) {
            var session = linked(record::getSession);
            if (session == null || !onDate(session.getSessionDate(), window)) continue;
            if ("EXCUSED".equals(record.getStatus())) continue;
            total++;
            if ("PRESENT".equals(record.getStatus()) || "LATE".equals(record.getStatus())) attended++;
        }
        return new long[] { attended, total };
    }

    private boolean studentVisible(UUID studentId, Set<UUID> allowed, Window window) {
        if (studentId == null) return false;
        var enrolments = enrolmentRepository.findAllByStudentIdAndStatus(studentId, "ACTIVE");
        if (enrolments.isEmpty()) return allowed == null && window.batchId() == null;
        return enrolments.stream().anyMatch(enrolment -> batchOk(linked(enrolment::getBatch), allowed, window));
    }

    private boolean attemptIn(AssessmentAttempt attempt, Set<UUID> allowed, Window window) {
        var student = linked(attempt::getStudent);
        if (student == null) return false;
        if (!onDateTime(attempt.getCompletedAt() != null ? attempt.getCompletedAt() : attempt.getStartedAt(), window)) return false;
        return studentVisible(student.getId(), allowed, window);
    }

    private boolean templateVisible(AssessmentTemplate template, Set<UUID> allowed, Window window) {
        if (allowed == null && window.batchId() == null) return true;
        var audience = audienceRepository.findByTemplateId(template.getId());
        if (!audience.isEmpty()) {
            return audience.stream().anyMatch(row -> {
                var student = linked(row::getStudent);
                return student != null && studentVisible(student.getId(), allowed, window);
            });
        }
        var programme = linked(template::getProgramme);
        if (programme == null) return allowed == null && window.batchId() == null;
        return batchRepository.findByProgrammeId(programme.getId()).stream()
                .anyMatch(batch -> batchOk(batch, allowed, window));
    }

    private <T> T linked(java.util.function.Supplier<T> load) {
        try {
            return load.get();
        } catch (EntityNotFoundException ex) {
            return null;
        }
    }

    private int plannedDays(Batch batch) {
        var programme = batch == null ? null : linked(batch::getProgramme);
        if (programme == null) return 0;
        return curriculumDays(programme.getId());
    }

    private int curriculumDays(UUID programmeId) {
        if (programmeId == null) return 0;
        return versionRepository.currentForProgramme(programmeId)
                .map(version -> moduleRepository.findByCurriculumVersionIdOrderByDayNumberAsc(version.getId()).size())
                .orElse(0);
    }
}
