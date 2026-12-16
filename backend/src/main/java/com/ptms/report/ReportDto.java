package com.ptms.report;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public class ReportDto {

    public record AttendanceReport(
            UUID collegeId,
            long totalStudents,
            long totalSessionsConducted,
            double overallAttendanceRate,
            List<BatchAttendanceSummary> batchSummaries,
            double attendanceThreshold,
            String attendanceRule
    ) {}

    public record BatchAttendanceSummary(
            UUID batchId,
            String batchName,
            long studentCount,
            long sessionsConducted,
            double attendanceRate
    ) {}

    public record Defaulter(
            UUID studentId,
            String registerNumber,
            String fullName,
            String batchName,
            double attendancePercentage,
            long attendedSessions,
            long totalSessions,
            boolean attendanceRecorded
    ) {}

    public record FollowUp(
            UUID studentId,
            String registerNumber,
            String fullName,
            String batchName,
            String department,
            double attendancePercentage,
            List<String> reasons
    ) {}

    public record AssignmentLine(
            UUID id,
            String title,
            String batchName,
            LocalDateTime dueAt,
            LocalDateTime publishedAt,
            long received,
            long awaitingSubmission,
            long waitingReview,
            long scored,
            double submissionRate
    ) {}

    public record AssignmentReport(
            long assignments,
            long waitingForEvaluation,
            long evaluated,
            long drafts,
            List<AssignmentLine> lines
    ) {}

    public record ScoreComparison(
            Double preAveragePercent,
            Double postAveragePercent,
            int preAttempts,
            int postAttempts,
            int pairedStudents,
            Double pairedGap
    ) {}

    public record BatchPerformance(
            String batchName,
            long students,
            double attendanceRate,
            double submissionRate,
            long sessionsCompleted,
            long sessionsPlanned
    ) {}

    public record TrainerPerformance(String trainerName, long sessions, long completedSessions) {}

    public record PerformanceBundle(java.util.List<BatchPerformance> batches, java.util.List<TrainerPerformance> trainers) {}

    public record ProgrammeProgressReport(
            UUID programmeId,
            String programmeName,
            int plannedSessions,
            long completedSessions,
            double completionPercentage,
            long totalStudentsEnrolled,
            int activeBatches,
            boolean planConfigured
    ) {}

    public record AssessmentLine(
            UUID id,
            String title,
            String assessmentType,
            LocalDateTime publishedAt,
            long started,
            long inExam,
            long awaitingGrade,
            long graded,
            long notStarted,
            Double averagePercent,
            Double passRate
    ) {}

    public record AssessmentReport(List<AssessmentLine> lines) {}

    public record AssessmentResult(
            UUID attemptId,
            String studentName,
            String registerNumber,
            String status,
            BigDecimal score,
            BigDecimal maxMarks,
            Boolean passed,
            LocalDateTime submittedAt
    ) {}

    public record StudentHours(
            UUID studentId,
            String registerNumber,
            String fullName,
            String batchName,
            double classHours,
            double assessmentHours,
            double totalHours,
            long sessionsAttended
    ) {}

    public record HoursReport(
            double totalHours,
            int studentCount,
            List<StudentHours> lines,
            String rule
    ) {}
}
