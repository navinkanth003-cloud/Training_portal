package com.ptms.assignment;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public class AssignmentDto {

    public record Response(
            UUID id,
            UUID moduleId,
            String moduleTitle,
            UUID batchId,
            String batchName,
            String title,
            String description,
            String instructions,
            LocalDateTime dueAt,
            Boolean allowResubmission,
            String status,
            int submissionCount,
            LocalDateTime createdAt,
            String createdByName,
            Boolean hasPromptAudio,
            String responseType,
            String audienceLabel,
            int pendingGradeCount,
            int evaluatedCount,
            Boolean hasPromptImage
    ) {}

    public record CreateRequest(
            UUID moduleId,
            UUID batchId,

            @NotBlank(message = "Title is required")
            String title,

            String description,
            String instructions,
            LocalDateTime dueAt,
            Boolean allowResubmission,
            String responseType,
            List<UUID> studentIds,
            String imageFileName,
            String imageBase64,
            String audioFileName,
            String audioBase64
    ) {}

    public record UpdateRequest(
            String title,
            String description,
            String instructions,
            LocalDateTime dueAt,
            String responseType,
            String imageFileName,
            String imageBase64,
            String audioFileName,
            String audioBase64
    ) {}

    public record SubmitRequest(
            @NotNull(message = "Assignment ID is required")
            UUID assignmentId,

            String content,
            String fileName,
            String storageKey,
            Boolean draft,
            String audioName,
            String audioKey
    ) {}

    public record SubmissionResponse(
            UUID id,
            UUID assignmentId,
            String assignmentTitle,
            UUID studentId,
            String studentName,
            String registerNumber,
            String content,
            String fileName,
            LocalDateTime submittedAt,
            String status,
            BigDecimal marks,
            String teacherComments,
            String evaluatedByName,
            LocalDateTime evaluatedAt,
            String audioName
    ) {}

    public record MineResponse(
            Response assignment,
            SubmissionResponse submission
    ) {}

    public record EvaluateRequest(
            @NotNull(message = "Marks are required")
            BigDecimal marks,

            String teacherComments
    ) {}
}
