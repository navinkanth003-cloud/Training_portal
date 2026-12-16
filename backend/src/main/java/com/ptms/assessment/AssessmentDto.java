package com.ptms.assessment;

import jakarta.validation.Valid;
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
            UUID targetStudentId,
            String targetStudentName,
            List<CriteriaResponse> criteria,
            List<QuestionResponse> questions,
            LocalDateTime createdAt,
            String createdByName,
            Boolean hasPromptAudio,
            String scoreReveal,
            Integer scoreRevealMinutes,
            String audienceLabel,
            String instructions,
            String examMode,
            LocalDateTime availableFrom,
            LocalDateTime availableUntil,
            BigDecimal passMarks,
            Integer maxAttempts,
            Boolean shuffleQuestions,
            Boolean shuffleOptions,
            String navigation,
            String focusPolicy,
            Integer focusLimit,
            Boolean releaseAnswers,
            Integer waitingToGrade,
            Integer inProgressCount,
            Integer gradedCount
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
            Integer sortOrder,
            String explanation,
            String scoring,
            Boolean hasImage
    ) {}

    public record CreateCriterionRequest(
            @NotBlank(message = "Criterion name is required")
            String criterionName,
            @NotNull BigDecimal maxMarks,
            String description
    ) {}

    public record CreateQuestionRequest(
            @NotBlank(message = "Question text is required")
            String questionText,
            @NotBlank(message = "Question type is required")
            String questionType,
            String options,
            String correctAnswer,
            BigDecimal marks,
            String explanation,
            String scoring
    ) {}

    public record CreateTemplateRequest(
            UUID programmeId,

            @NotBlank(message = "Title is required")
            String title,

            @NotBlank(message = "Assessment type is required")
            String assessmentType,

            BigDecimal maxMarks,
            Integer timeLimitMinutes,
            UUID studentId,
            String questionText,
            String questionType,
            String options,
            String correctAnswer,
            List<QuestionDraft> questions,
            String scoreReveal,
            Integer scoreRevealMinutes,
            List<UUID> studentIds,
            String instructions,
            String examMode,
            LocalDateTime availableFrom,
            LocalDateTime availableUntil,
            BigDecimal passMarks,
            Integer maxAttempts,
            Boolean shuffleQuestions,
            Boolean shuffleOptions,
            String navigation,
            String focusPolicy,
            Integer focusLimit,
            Boolean releaseAnswers
    ) {}

    public record QuestionDraft(
            String questionText,
            String questionType,
            String options,
            String correctAnswer,
            BigDecimal marks,
            String explanation,
            String scoring,
            String imageFileName,
            String imageBase64,
            String audioFileName,
            String audioBase64
    ) {}

    public record AttemptAnswerSubmission(
            UUID questionId,
            String answerText
    ) {}

    public record SubmitAttemptRequest(
            @NotNull UUID templateId,
            UUID sessionId,
            List<AttemptAnswerSubmission> answers,
            String response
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
            LocalDateTime completedAt,
            String trainerComments,
            Boolean scoreVisible,
            LocalDateTime scoreAvailableAt,
            Boolean autoGraded,
            LocalDateTime deadlineAt,
            Integer focusCount,
            Boolean flagged,
            Integer attemptNumber,
            String autoSubmitReason,
            Integer answeredCount,
            Integer questionCount,
            Boolean passed
    ) {}

    public record AnswerReview(
            UUID answerId,
            String questionText,
            String answerText,
            String fileName,
            String questionType,
            BigDecimal marks,
            BigDecimal marksAwarded,
            String correctAnswer,
            UUID questionId,
            Boolean hasImage,
            Boolean hasAudio
    ) {}

    public record ResultAnswer(
            String questionText,
            String questionType,
            String yourAnswer,
            String correctAnswer,
            BigDecimal marks,
            BigDecimal marksAwarded
    ) {}

    public record AttemptResult(
            UUID attemptId,
            String title,
            BigDecimal totalScore,
            BigDecimal maxMarks,
            Boolean passed,
            String trainerComments,
            boolean answersReleased,
            List<ResultAnswer> answers
    ) {}

    public record AttemptReview(
            UUID id,
            UUID studentId,
            String studentName,
            BigDecimal totalScore,
            BigDecimal maxMarks,
            String status,
            String trainerComments,
            List<AnswerReview> answers,
            Boolean autoGraded,
            Integer focusCount,
            Boolean flagged,
            LocalDateTime startedAt,
            LocalDateTime completedAt,
            LocalDateTime deadlineAt,
            String autoSubmitReason
    ) {}

    public record QuestionMark(
            @NotNull UUID questionId,
            @NotNull BigDecimal marks
    ) {}

    public record GradeAttemptRequest(
            BigDecimal score,
            String comments,
            @Valid List<QuestionMark> questions
    ) {}

    public record SaveAnswerRequest(UUID questionId, String answerText, Boolean markedForReview) {}

    public record FocusRequest(String eventType) {}

    public record FocusResult(int focusCount, boolean flagged, boolean submitted, String message) {}

    public record PaperQuestion(
            UUID id,
            String questionText,
            String questionType,
            List<String> options,
            BigDecimal marks,
            String savedAnswer,
            String fileName,
            Boolean markedForReview,
            Boolean hasImage,
            String imageData,
            Boolean hasAudio,
            String audioData
    ) {}

    public record ExamPaper(
            AttemptResponse attempt,
            String instructions,
            String examMode,
            String navigation,
            String focusPolicy,
            Integer focusLimit,
            Integer timeLimitMinutes,
            BigDecimal maxMarks,
            BigDecimal passMarks,
            Integer maxAttempts,
            Integer attemptsUsed,
            String teacherName,
            List<PaperQuestion> questions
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
