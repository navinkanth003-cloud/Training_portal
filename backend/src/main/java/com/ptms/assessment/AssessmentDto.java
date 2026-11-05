package com.ptms.assessment;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public class AssessmentDto {

    public record TemplateResponse(
            UUID id,
            UUID programmeId,
            String title,
            String assessmentType,
            BigDecimal maxMarks,
            Integer timeLimitMinutes,
            String status,
            List<CriteriaResponse> criteria,
            List<QuestionResponse> questions,
            LocalDateTime createdAt
    ) {}

    public record CriteriaResponse(
            UUID id,
            String criterionName,
            BigDecimal maxMarks,
            String description,
            Integer sortOrder
    ) {}

    public record QuestionResponse(
            UUID id,
            String questionText,
            String questionType,
            String options,
            BigDecimal marks,
            Integer sortOrder
    ) {}

    public record CreateTemplateRequest(
            UUID programmeId,

            @NotBlank(message = "Title is required")
            String title,

            @NotBlank(message = "Assessment type is required")
            String assessmentType,

            BigDecimal maxMarks,
            Integer timeLimitMinutes
    ) {}

    public record AttemptAnswerSubmission(
            @NotNull UUID questionId,
            String answerText
    ) {}

    public record SubmitAttemptRequest(
            @NotNull UUID templateId,
            UUID sessionId,
            List<AttemptAnswerSubmission> answers
    ) {}

    public record AttemptResponse(
            UUID id,
            UUID templateId,
            String templateTitle,
            UUID studentId,
            String studentName,
            BigDecimal totalScore,
            String status,
            LocalDateTime startedAt,
            LocalDateTime completedAt
    ) {}

    public record EvaluateStudentRequest(
            @NotNull UUID studentId,
            UUID sessionId,
            UUID criterionId,
            @NotNull BigDecimal score,
            BigDecimal maxScore,
            String comments
    ) {}
}
