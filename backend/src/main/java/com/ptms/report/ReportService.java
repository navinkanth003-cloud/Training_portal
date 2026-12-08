package com.ptms.report;

import com.ptms.assessment.AssessmentAttemptRepository;
import com.ptms.assignment.AssignmentRepository;
import com.ptms.assignment.AssignmentSubmissionRepository;
import com.ptms.attendance.AttendanceRecordRepository;
import com.ptms.batch.Batch;
import com.ptms.batch.BatchEnrolmentRepository;
import com.ptms.batch.BatchRepository;
import com.ptms.common.exception.ResourceNotFoundException;
import com.ptms.programme.Programme;
import com.ptms.programme.ProgrammeRepository;
import com.ptms.settings.SettingsService;
import com.ptms.student.StudentRepository;
import com.ptms.teacher.TeacherRepository;
import com.ptms.timetable.TrainingSession;
import com.ptms.timetable.TrainingSessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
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
    private final TeacherRepository teacherRepository;
    private final SettingsService settingsService;

    @Transactional(readOnly = true)
    public ReportDto.AttendanceReport getAttendanceReport(UUID collegeId, Set<UUID> allowed) {
        List<Batch> batches = batchRepository.findAll().stream()
                .filter(batch -> allowed == null || allowed.contains(batch.getId()))
                .toList();
        List<ReportDto.BatchAttendanceSummary> summaries = new ArrayList<>();

        long totalStudents = 0;
        long totalSessions = 0;

        for (Batch b : batches) {
            long count = enrolmentRepository.countActiveEnrolments(b.getId());
            List<TrainingSession> sessions = sessionRepository.findByBatchId(b.getId());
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
            for (TrainingSession session : sessionRepository.findByBatchId(batch.getId())) {
                for (var record : attendanceRepository.findBySessionId(session.getId())) {
                    if ("EXCUSED".equals(record.getStatus())) continue;
                    countableAll++;
                    if ("PRESENT".equals(record.getStatus()) || "LATE".equals(record.getStatus())) attendedTotal++;
                }
            }
        }
        double overallRate = countableAll > 0 ? Math.round(attendedTotal * 1000.0 / countableAll) / 10.0 : 0.0;
        return new ReportDto.AttendanceReport(collegeId, totalStudents, totalSessions, overallRate, summaries);
    }

    @Transactional(readOnly = true)
    public List<ReportDto.Defaulter> defaulters(Double threshold, Set<UUID> allowed) {
        double limit = threshold != null ? threshold : settingsService.current().attendanceThreshold().doubleValue();
        List<ReportDto.Defaulter> rows = new ArrayList<>();
        for (Batch batch : batchRepository.findAll()) {
            if (allowed != null && !allowed.contains(batch.getId())) continue;
            enrolmentRepository.findActiveWithStudentByBatchId(batch.getId()).forEach(enrolment -> {
                var student = enrolment.getStudent();
                long attended = attendanceRepository.countAttendedSessions(student.getId());
                long total = attendanceRepository.countTotalMarkedSessions(student.getId());
                double pct = total > 0 ? Math.round(attended * 1000.0 / total) / 10.0 : 0.0;
                if (total > 0 && pct < limit) {
                    rows.add(new ReportDto.Defaulter(student.getId(), student.getRegisterNumber(), student.getUser().getFullName(), batch.getBatchName(), pct, attended, total));
                }
            });
        }
        return rows;
    }

    @Transactional(readOnly = true)
    public List<ReportDto.FollowUp> followUps(Set<UUID> allowed) {
        double limit = settingsService.current().attendanceThreshold().doubleValue();
        LocalDateTime now = LocalDateTime.now();
        List<ReportDto.FollowUp> rows = new ArrayList<>();
        for (Batch batch : batchRepository.findAll()) {
            if (allowed != null && !allowed.contains(batch.getId())) continue;
            var assignments = assignmentRepository.findByBatchId(batch.getId()).stream()
                    .filter(item -> "PUBLISHED".equals(item.getStatus()) && item.getDueAt() != null && item.getDueAt().isBefore(now))
                    .toList();
            enrolmentRepository.findActiveWithStudentByBatchId(batch.getId()).forEach(enrolment -> {
                var student = enrolment.getStudent();
                long attended = attendanceRepository.countAttendedSessions(student.getId());
                long total = attendanceRepository.countTotalMarkedSessions(student.getId());
                double pct = total > 0 ? Math.round(attended * 1000.0 / total) / 10.0 : 0.0;
                List<String> reasons = new ArrayList<>();
                if (total > 0 && pct < limit) {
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
                            student.getUser().getFullName(),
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
    public ReportDto.AssignmentReport assignmentReport(Set<UUID> allowed) {
        if (allowed == null) {
            return new ReportDto.AssignmentReport(
                assignmentRepository.count(),
                submissionRepository.countByStatus("SUBMITTED"),
                submissionRepository.countByStatus("EVALUATED"),
                submissionRepository.countByStatus("DRAFT")
            );
        }
        long assignments = 0;
        long waiting = 0;
        long evaluated = 0;
        long drafts = 0;
        for (UUID batchId : allowed) {
            for (var assignment : assignmentRepository.findByBatchId(batchId)) {
                assignments++;
                for (var submission : submissionRepository.findByAssignmentId(assignment.getId())) {
                    if ("SUBMITTED".equals(submission.getStatus())) waiting++;
                    else if ("EVALUATED".equals(submission.getStatus())) evaluated++;
                    else if ("DRAFT".equals(submission.getStatus())) drafts++;
                }
            }
        }
        return new ReportDto.AssignmentReport(assignments, waiting, evaluated, drafts);
    }

    @Transactional(readOnly = true)
    public ReportDto.ProgrammeProgressReport getProgrammeProgress(UUID programmeId, Set<UUID> allowed) {
        Programme programme = programmeRepository.findById(programmeId)
                .orElseThrow(() -> new ResourceNotFoundException("Programme not found with id: " + programmeId));

        List<Batch> batches = batchRepository.findByProgrammeId(programmeId).stream()
                .filter(batch -> allowed == null || allowed.contains(batch.getId()))
                .toList();
        if (allowed != null && batches.isEmpty()) {
            throw new ResourceNotFoundException("That programme is outside the batches you can access");
        }
        int plannedSessions = batches.size() * 10; // 10 modules per batch
        long completedSessions = 0;
        long totalEnrolled = 0;

        for (Batch b : batches) {
            totalEnrolled += enrolmentRepository.countActiveEnrolments(b.getId());
            completedSessions += sessionRepository.findByBatchId(b.getId()).stream()
                    .filter(s -> "COMPLETED".equals(s.getStatus()))
                    .count();
        }

        double pct = plannedSessions > 0 ? (double) completedSessions / plannedSessions * 100.0 : 0.0;

        return new ReportDto.ProgrammeProgressReport(
                programme.getId(),
                programme.getName(),
                plannedSessions,
                completedSessions,
                Math.round(pct * 10.0) / 10.0,
                totalEnrolled,
                batches.size()
        );
    }

    @Transactional(readOnly = true)
    public ReportDto.ScoreComparison comparison(Set<UUID> allowed) {
        double pre = 0;
        double post = 0;
        int preCount = 0;
        int postCount = 0;
        for (var attempt : attemptRepository.findAll()) {
            if (attempt.getTotalScore() == null || attempt.getTemplate() == null || attempt.getTemplate().getMaxMarks() == null
                    || attempt.getTemplate().getMaxMarks().doubleValue() == 0) continue;
            if (allowed != null) {
                var enrolment = enrolmentRepository.findByStudentIdAndStatus(attempt.getStudent().getId(), "ACTIVE");
                if (enrolment.isEmpty() || !allowed.contains(enrolment.get().getBatch().getId())) continue;
            }
            double pct = attempt.getTotalScore().doubleValue() * 100.0 / attempt.getTemplate().getMaxMarks().doubleValue();
            if ("PRE_TRAINING".equals(attempt.getTemplate().getAssessmentType())) {
                pre += pct;
                preCount++;
            } else if ("POST_TRAINING".equals(attempt.getTemplate().getAssessmentType())) {
                post += pct;
                postCount++;
            }
        }
        return new ReportDto.ScoreComparison(
                preCount == 0 ? null : Math.round(pre / preCount * 10.0) / 10.0,
                postCount == 0 ? null : Math.round(post / postCount * 10.0) / 10.0,
                preCount,
                postCount
        );
    }

    @Transactional(readOnly = true)
    public List<ReportDto.BatchPerformance> batchPerformance(Set<UUID> allowed) {
        List<ReportDto.BatchPerformance> rows = new ArrayList<>();
        for (Batch batch : batchRepository.findAll()) {
            if (allowed != null && !allowed.contains(batch.getId())) continue;
            long students = enrolmentRepository.countActiveEnrolments(batch.getId());
            var sessions = sessionRepository.findByBatchId(batch.getId()).stream().filter(session -> !"CANCELLED".equals(session.getStatus())).toList();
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
                    sessions.size()
            ));
        }
        return rows;
    }

    @Transactional(readOnly = true)
    public List<ReportDto.TrainerPerformance> trainerPerformance(Set<UUID> allowed) {
        return teacherRepository.findAll().stream().map(teacher -> {
            var sessions = sessionRepository.findByTeacherId(teacher.getId()).stream()
                    .filter(session -> allowed == null || allowed.contains(session.getBatch().getId()))
                    .toList();
            if (allowed != null && sessions.isEmpty()) return null;
            long completed = sessions.stream().filter(session -> "COMPLETED".equals(session.getStatus())).count();
            return new ReportDto.TrainerPerformance(teacher.getUser().getFullName(), sessions.size(), completed);
        }).filter(row -> row != null).toList();
    }
}
