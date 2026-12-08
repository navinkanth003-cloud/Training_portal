
package com.ptms.attendance;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public class AttendanceDto {

    public record RecordResponse(
            UUID id,
            UUID sessionId,
            UUID studentId,
            String registerNumber,
            String studentName,
            String status,
            String markedByName,
            LocalDateTime markedAt
    ) {}

    public record MarkSingleRequest(
            @NotNull UUID studentId,
            @NotBlank String status
    ) {}

    public record MarkSessionRequest(
            @NotNull UUID sessionId,
            @NotEmpty List<MarkSingleRequest> records
    ) {}

    public record CorrectionRequest(
            @NotNull UUID attendanceId,
            @NotBlank String newStatus,
            @NotBlank String reason
    ) {}

    public record CorrectionResponse(
            UUID id,
            UUID attendanceId,
            String studentName,
            String registerNumber,
            String oldStatus,
            String newStatus,
            String reason,
            String requestedByName,
            String approvedByName,
            String status,
            String decisionNote,
            LocalDateTime createdAt
    ) {}

    public record HistoryRow(
            UUID id,
            UUID sessionId,
            java.time.LocalDate sessionDate,
            String moduleTitle,
            String batchName,
            String status
    ) {}

    public record Breakdown(long present, long late, long absent, long excused) {}

    public record MyAttendance(
            StudentSummary summary,
            Breakdown breakdown,
            List<HistoryRow> records,
            List<CorrectionResponse> corrections
    ) {}

    public record StudentSummary(
            UUID studentId,
            String registerNumber,
            String fullName,
            long attendedSessions,
            long totalSessions,
            double attendancePercentage
    ) {}
}
