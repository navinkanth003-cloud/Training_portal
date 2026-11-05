package com.ptms.timetable;

import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

public class TimetableDto {

    public record SessionResponse(
            UUID id,
            UUID batchId,
            String batchName,
            UUID moduleId,
            String moduleTitle,
            Integer dayNumber,
            UUID classroomId,
            String roomName,
            LocalDate sessionDate,
            LocalTime startTime,
            LocalTime endTime,
            String status,
            String notes,
            List<TeacherAssignmentResponse> teachers,
            LocalDateTime createdAt
    ) {}

    public record TeacherAssignmentResponse(
            UUID id,
            UUID teacherId,
            String teacherName,
            String assignmentType
    ) {}

    public record CreateSessionRequest(
            @NotNull(message = "Batch ID is required")
            UUID batchId,

            UUID moduleId,
            UUID classroomId,

            @NotNull(message = "Session date is required")
            LocalDate sessionDate,

            @NotNull(message = "Start time is required")
            LocalTime startTime,

            @NotNull(message = "End time is required")
            LocalTime endTime,

            List<UUID> teacherIds,
            String notes
    ) {}

    public record UpdateSessionRequest(
            UUID moduleId,
            UUID classroomId,
            LocalDate sessionDate,
            LocalTime startTime,
            LocalTime endTime,
            List<UUID> teacherIds,
            String status,
            String notes
    ) {}

    public record ConflictValidationRequest(
            UUID sessionId,
            @NotNull UUID batchId,
            UUID classroomId,
            @NotNull LocalDate sessionDate,
            @NotNull LocalTime startTime,
            @NotNull LocalTime endTime,
            List<UUID> teacherIds
    ) {}

    public record ConflictReport(
            boolean hasConflicts,
            List<String> errors
    ) {}
}
