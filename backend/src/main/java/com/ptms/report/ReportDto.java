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
