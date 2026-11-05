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
            LocalDateTime createdAt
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
