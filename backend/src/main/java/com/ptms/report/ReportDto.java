package com.ptms.report;

import java.util.List;
import java.util.UUID;

public class ReportDto {

    public record AttendanceReport(
            UUID collegeId,
            long totalStudents,
            long totalSessionsConducted,
            double overallAttendanceRate,
            List<BatchAttendanceSummary> batchSummaries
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
            long totalSessions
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

    public record AssignmentReport(
            long assignments,
            long waitingForEvaluation,
            long evaluated,
            long drafts
    ) {}

    public record ScoreComparison(Double preAveragePercent, Double postAveragePercent, int preAttempts, int postAttempts) {}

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
            int activeBatches
    ) {}
}
